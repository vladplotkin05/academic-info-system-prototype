package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.WaitlistRequest;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.Waitlist;
import sk.tuke.ais.exception.AlreadyEnrolledException;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.PrerequisiteNotMetException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.exception.WaitlistConflictException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.repository.WaitlistRepository;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class WaitlistService {

    private static final Set<String> PASSING_GRADES = Set.of("A", "B", "C", "D", "E");
    private static final Set<EnrollmentStatus> BLOCKING_STATUSES =
            EnumSet.of(EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED);

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final GradeRepository gradeRepository;
    private final WaitlistRepository waitlistRepository;

    @Transactional
    public void join(WaitlistRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new StudentNotFoundException(request.studentId()));
        Course course = courseRepository.findByIdForUpdate(request.courseId())
                .orElseThrow(() -> new CourseNotFoundException(request.courseId()));

        enrollmentRepository.findFirstByStudentIdAndCourseIdAndStatusIn(
                        student.getId(), course.getId(), BLOCKING_STATUSES)
                .ifPresent(enrollment -> {
                    throw new AlreadyEnrolledException(course.getCode(), enrollment.getStatus());
                });

        List<String> missing = course.getPrerequisites().stream()
                .filter(prerequisite -> !gradeRepository.existsByStudent_IdAndCourse_IdAndGradeValueIn(
                        student.getId(), prerequisite.getId(), PASSING_GRADES))
                .map(Course::getCode).sorted().toList();
        if (!missing.isEmpty()) throw new PrerequisiteNotMetException(course.getCode(), missing);

        long occupied = enrollmentRepository.countByCourseIdAndStatus(course.getId(), EnrollmentStatus.ENROLLED);
        if (occupied < course.getCapacity()) {
            throw new WaitlistConflictException("Predmet ešte má voľné miesto. Zapíšte sa priamo.");
        }
        if (waitlistRepository.findByStudent_IdAndCourse_Id(student.getId(), course.getId()).isPresent()) {
            throw new WaitlistConflictException("Na náhradníckom zozname predmetu už ste zaradený.");
        }
        waitlistRepository.save(new Waitlist(student, course));
    }
}
