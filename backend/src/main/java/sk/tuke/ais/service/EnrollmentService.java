package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.EnrollmentResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.AlreadyEnrolledException;
import sk.tuke.ais.exception.CourseFullException;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.PrerequisiteNotMetException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class EnrollmentService {

    /** Stavy, pri ktorých už nemožno predmet zapísať znova. */
    private static final Set<EnrollmentStatus> BLOCKING_STATUSES =
            EnumSet.of(EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED);

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Transactional
    public EnrollmentResponse enrollStudent(Long studentId, Long courseId) {

        // 1. Existencia entít. Predmet sa načíta so zámkom (FOR UPDATE), ktorý drží
        //    do konca transakcie. Všetky ďalšie kontroly sú preto bezpečné voči súbehu.
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        Course course = courseRepository.findByIdForUpdate(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));

        // 2. Duplicita: už zapísaný alebo už absolvovaný predmet.
        enrollmentRepository
                .findFirstByStudentIdAndCourseIdAndStatusIn(studentId, courseId, BLOCKING_STATUSES)
                .ifPresent(existing -> {
                    throw new AlreadyEnrolledException(course.getCode(), existing.getStatus());
                });

        // 3. Prerekvizity: každá musí byť v stave COMPLETED. Chýbajúce zbierame
        //    všetky naraz, nech študent vidí celý zoznam, nie len prvú chybu.
        Set<Course> required = course.getPrerequisites();
        if (!required.isEmpty()) {
            Set<Long> completedIds = enrollmentRepository
                    .findCourseIdsByStudentIdAndStatus(studentId, EnrollmentStatus.COMPLETED);
            List<String> missing = required.stream()
                    .filter(prerequisite -> !completedIds.contains(prerequisite.getId()))
                    .map(Course::getCode)
                    .sorted()
                    .toList();
            if (!missing.isEmpty()) {
                throw new PrerequisiteNotMetException(course.getCode(), missing);
            }
        }

        // 4. Kapacita: kontroluje sa až posledná, aby študent bez splnených
        //    prerekvizít nedostal zavádzajúcu správu, že je predmet plný.
        long occupied = enrollmentRepository.countByCourseIdAndStatus(courseId, EnrollmentStatus.ENROLLED);
        if (occupied >= course.getCapacity()) {
            throw new CourseFullException(course.getCode(), course.getCapacity());
        }

        Enrollment saved = enrollmentRepository.save(Enrollment.enroll(student, course));
        log.info("Študent {} zapísaný na predmet {} ({}/{} miest)",
                student.getPersonalNumber(), course.getCode(), occupied + 1, course.getCapacity());

        return EnrollmentResponse.from(saved);
    }
}
