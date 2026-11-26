package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import sk.tuke.ais.api.GradeRequest;
import sk.tuke.ais.api.GradeResponse;
import sk.tuke.ais.api.GradeStudentResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.StudentRole;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.service.GradeService;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GradeServiceTest {

    @Mock
    private StudentRepository studentRepository;
    @Mock
    private GradeRepository gradeRepository;
    @Mock
    private CourseRepository courseRepository;

    @InjectMocks
    private GradeService gradeService;

    @Test
    void grantGrade_withZapocetAndSkuskaBreakdown_computesSumAndLetterGrade() {
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        student.setId(1L);
        Course course = new Course("ATIK1", "Aktuálne trendy", 6, 40);
        course.setId(10L);

        when(studentRepository.findById(1L)).thenReturn(Optional.of(student));
        when(courseRepository.findById(10L)).thenReturn(Optional.of(course));
        when(gradeRepository.findFirstByStudent_IdAndCourse_IdAndAcademicYear(1L, 10L, "2026/2027"))
                .thenReturn(Optional.empty());
        when(gradeRepository.findFirstByStudent_IdAndCourse_IdOrderByAcademicYearDesc(1L, 10L))
                .thenReturn(Optional.empty());
        when(gradeRepository.save(any(Grade.class))).thenAnswer(inv -> inv.getArgument(0));

        GradeRequest request = new GradeRequest(1L, 10L, null, "2026/2027", 35, 52, false);
        GradeResponse result = gradeService.grantGrade(request);

        assertEquals(87, result.percentage());
        assertEquals("B", result.gradeValue());
        assertEquals(35, result.zapocetPoints());
        assertEquals(52, result.skuskaPoints());
        assertEquals(false, result.zapocetOnly());
    }

    @Test
    void grantGrade_whenZapocetOnlyWithEnoughPoints_assignsInterimZGrade() {
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        student.setId(1L);
        Course course = new Course("PSI", "Softvérové inžinierstvo", 6, 40);
        course.setId(11L);

        when(studentRepository.findById(1L)).thenReturn(Optional.of(student));
        when(courseRepository.findById(11L)).thenReturn(Optional.of(course));
        when(gradeRepository.findFirstByStudent_IdAndCourse_IdAndAcademicYear(1L, 11L, "2026/2027"))
                .thenReturn(Optional.empty());
        when(gradeRepository.findFirstByStudent_IdAndCourse_IdOrderByAcademicYearDesc(1L, 11L))
                .thenReturn(Optional.empty());
        when(gradeRepository.save(any(Grade.class))).thenAnswer(inv -> inv.getArgument(0));

        GradeRequest request = new GradeRequest(1L, 11L, null, "2026/2027", 28, null, true);
        GradeResponse result = gradeService.grantGrade(request);

        assertEquals("Z", result.gradeValue());
        assertEquals(28, result.zapocetPoints());
        assertTrue(Boolean.TRUE.equals(result.zapocetOnly()));
    }

    @Test
    void grantGrade_whenBreakdownAndPercentageMissing_throwsIllegalArgumentException() {
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        student.setId(1L);
        Course course = new Course("DBS", "Databázové systémy", 6, 24);
        course.setId(12L);

        when(studentRepository.findById(1L)).thenReturn(Optional.of(student));
        when(courseRepository.findById(12L)).thenReturn(Optional.of(course));

        GradeRequest invalid = new GradeRequest(1L, 12L, null, "2026/2027", null, null, false);
        assertThrows(IllegalArgumentException.class, () -> gradeService.grantGrade(invalid));
    }

    @Test
    void getGradeableStudents_filtersOutStaffRolesAndSortsByLastName() {
        Student teacher = new Student("TEACHER", "Peter", "Skúšobný", "hash");
        teacher.setId(1L);
        teacher.setRole(StudentRole.TEACHER);
        Student s1 = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        s1.setId(2L);
        s1.setRole(StudentRole.STUDENT);
        Student s2 = new Student("AIS2026002", "Peter", "Adamík", "hash");
        s2.setId(3L);
        s2.setRole(StudentRole.STUDENT);

        when(studentRepository.findAll()).thenReturn(List.of(teacher, s1, s2));

        List<GradeStudentResponse> list = gradeService.getGradeableStudents();
        assertEquals(2, list.size());
        assertEquals("AIS2026002", list.get(0).personalNumber());
        assertEquals("AIS2026001", list.get(1).personalNumber());
    }
}
