package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.EnrollmentResponse;
import sk.tuke.ais.api.EnrolledCourseResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Notification;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.Waitlist;
import sk.tuke.ais.exception.AlreadyEnrolledException;
import sk.tuke.ais.exception.CourseFullException;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.EnrollmentNotFoundException;
import sk.tuke.ais.exception.PrerequisiteNotMetException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.repository.WaitlistRepository;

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
    private final GradeRepository gradeRepository;
    private final WaitlistRepository waitlistRepository;
    private final NotificationRepository notificationRepository;

    private static final Set<String> PASSING_GRADES = Set.of("A", "B", "C", "D", "E");

    @Transactional(readOnly = true)
    public List<EnrolledCourseResponse> getEnrolledCourses(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new StudentNotFoundException(studentId);
        }
        return enrollmentRepository.findAllByStudentIdAndStatusOrderByCourse_CodeAsc(
                        studentId, EnrollmentStatus.ENROLLED).stream()
                .map(enrollment -> EnrolledCourseResponse.from(enrollment.getCourse()))
                .toList();
    }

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

        // 3. Prerekvizity: vyžaduje sa aspoň jedna úspešná známka A–E z každého
        //    povinného predmetu. FX ani chýbajúci záznam prerekvizitu nespĺňajú.
        Set<Course> required = course.getPrerequisites();
        if (!required.isEmpty()) {
            List<String> missing = required.stream()
                    .filter(prerequisite -> !gradeRepository.existsByStudent_IdAndCourse_IdAndGradeValueIn(
                            studentId, prerequisite.getId(), PASSING_GRADES))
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

    @Transactional
    public void unenrollStudent(Long studentId, Long courseId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        Course course = courseRepository.findByIdForUpdate(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));

        Enrollment enrollment = enrollmentRepository.findFirstByStudentIdAndCourseIdAndStatusIn(
                        studentId, courseId, EnumSet.of(EnrollmentStatus.ENROLLED))
                .orElseThrow(() -> new EnrollmentNotFoundException(studentId, courseId));

        enrollmentRepository.delete(enrollment);
        promoteNextWaitlistedStudent(course);
        log.info("Študent {} zrušil zápis na predmet {} (zostáva {} zapísaných)",
                student.getPersonalNumber(), course.getCode(),
                enrollmentRepository.countByCourseIdAndStatus(courseId, EnrollmentStatus.ENROLLED));
    }

    private void promoteNextWaitlistedStudent(Course course) {
        List<Waitlist> queue = waitlistRepository.findAllByCourse_IdOrderByTimestampAsc(course.getId());
        for (Waitlist entry : queue) {
            Student candidate = entry.getStudent();
            boolean alreadyBlocking = enrollmentRepository
                    .findFirstByStudentIdAndCourseIdAndStatusIn(candidate.getId(), course.getId(), BLOCKING_STATUSES)
                    .isPresent();
            waitlistRepository.delete(entry);
            if (alreadyBlocking) continue;

            enrollmentRepository.save(Enrollment.enroll(candidate, course));
            notificationRepository.save(new Notification(candidate,
                    "Uvoľnilo sa miesto na predmete " + course.getName()
                            + ", boli ste automaticky zapísaný."));
            log.info("Náhradník {} bol automaticky zapísaný na predmet {}",
                    candidate.getPersonalNumber(), course.getCode());
            return;
        }
    }
}
