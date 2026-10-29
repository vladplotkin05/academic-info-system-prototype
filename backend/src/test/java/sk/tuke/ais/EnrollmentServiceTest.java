package sk.tuke.ais;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import sk.tuke.ais.api.EnrollmentResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.AlreadyEnrolledException;
import sk.tuke.ais.exception.CourseFullException;
import sk.tuke.ais.exception.PrerequisiteNotMetException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.repository.WaitlistRepository;
import sk.tuke.ais.service.EnrollmentService;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EnrollmentServiceTest {

    private static final Long STUDENT_ID = 7L;
    private static final Long COURSE_ID = 10L;

    @Mock
    private StudentRepository studentRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private GradeRepository gradeRepository;
    @Mock
    private WaitlistRepository waitlistRepository;
    @Mock
    private NotificationRepository notificationRepository;

    @InjectMocks
    private EnrollmentService enrollmentService;

    private Student student;
    private Course course;

    @BeforeEach
    void setUp() {
        student = new Student("AIS2026007", "Alex", "Testovací", "heslo123");
        student.setId(STUDENT_ID);
        course = new Course("PRO1", "Programovanie I", 6, 2);
        course.setId(COURSE_ID);

        when(studentRepository.findById(STUDENT_ID)).thenReturn(Optional.of(student));
        when(courseRepository.findByIdForUpdate(COURSE_ID)).thenReturn(Optional.of(course));
    }

    private void givenNoExistingEnrollment() {
        when(enrollmentRepository.findFirstByStudentIdAndCourseIdAndStatusIn(
                eq(STUDENT_ID), eq(COURSE_ID), any())).thenReturn(Optional.empty());
    }

    @Test
    void enrollStudent_whenCourseHasRoom_returnsCreatedEnrollmentResponse() {
        // Given
        givenNoExistingEnrollment();
        when(enrollmentRepository.countByCourseIdAndStatus(COURSE_ID, EnrollmentStatus.ENROLLED))
                .thenReturn(1L);
        when(enrollmentRepository.save(any(Enrollment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // When
        EnrollmentResponse response = enrollmentService.enrollStudent(STUDENT_ID, COURSE_ID);

        // Then
        assertNotNull(response.enrolledAt());
        assertEquals(STUDENT_ID, response.studentId());
        assertEquals(COURSE_ID, response.courseId());
        assertEquals("PRO1", response.courseCode());
        assertEquals("Programovanie I", response.courseName());
        assertEquals(EnrollmentStatus.ENROLLED, response.status());
        verify(enrollmentRepository).save(any(Enrollment.class));
    }

    @Test
    void enrollStudent_whenStudentAlreadyEnrolled_throwsAlreadyEnrolledException() {
        // Given
        Enrollment existing = Enrollment.enroll(student, course);
        when(enrollmentRepository.findFirstByStudentIdAndCourseIdAndStatusIn(
                eq(STUDENT_ID), eq(COURSE_ID), any())).thenReturn(Optional.of(existing));

        // When / Then
        assertThrows(AlreadyEnrolledException.class,
                () -> enrollmentService.enrollStudent(STUDENT_ID, COURSE_ID));
        verify(enrollmentRepository, never())
                .countByCourseIdAndStatus(COURSE_ID, EnrollmentStatus.ENROLLED);
        verify(enrollmentRepository, never()).save(any(Enrollment.class));
    }

    @Test
    void enrollStudent_whenCourseIsAtCapacity_throwsCourseFullException() {
        // Given
        givenNoExistingEnrollment();
        when(enrollmentRepository.countByCourseIdAndStatus(COURSE_ID, EnrollmentStatus.ENROLLED))
                .thenReturn(2L);

        // When / Then
        assertThrows(CourseFullException.class,
                () -> enrollmentService.enrollStudent(STUDENT_ID, COURSE_ID));
        verify(enrollmentRepository, never()).save(any(Enrollment.class));
    }

    @Test
    void enrollStudent_whenPrerequisiteIsMissing_throwsPrerequisiteNotMetException() {
        // Given
        givenNoExistingEnrollment();
        Course prerequisite = new Course("PRO0", "Základy programovania", 5, 30);
        prerequisite.setId(3L);
        course.addPrerequisite(prerequisite);
        when(gradeRepository.existsByStudent_IdAndCourse_IdAndGradeValueIn(
                eq(STUDENT_ID), eq(3L), any())).thenReturn(false);

        // When
        PrerequisiteNotMetException exception = assertThrows(PrerequisiteNotMetException.class,
                () -> enrollmentService.enrollStudent(STUDENT_ID, COURSE_ID));

        // Then
        assertEquals(List.of("PRO0"), exception.getProperties().get("missingPrerequisites"));
        verify(enrollmentRepository, never())
                .countByCourseIdAndStatus(COURSE_ID, EnrollmentStatus.ENROLLED);
        verify(enrollmentRepository, never()).save(any(Enrollment.class));
    }
}
