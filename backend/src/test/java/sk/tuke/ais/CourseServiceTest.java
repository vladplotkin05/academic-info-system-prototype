package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import sk.tuke.ais.api.CourseResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.service.CourseService;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CourseServiceTest {

    @Mock
    private CourseRepository courseRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;

    @InjectMocks
    private CourseService courseService;

    @Test
    void getAllCourses_calculatesOccupiedAndFreePlacesForEveryCourse() {
        // Given
        Course programming = new Course("PRO1", "Programovanie I", 6, 10);
        programming.setId(1L);
        Course databases = new Course("DBS", "Databázové systémy", 5, 3);
        databases.setId(2L);
        Course algebra = new Course("MAT1", "Lineárna algebra", 5, 25);
        algebra.setId(3L);

        EnrollmentRepository.CourseOccupancy programmingOccupancy = occupancy(1L, 7L);
        EnrollmentRepository.CourseOccupancy databaseOccupancy = occupancy(2L, 3L);
        when(enrollmentRepository.countByCourse(EnrollmentStatus.ENROLLED))
                .thenReturn(List.of(programmingOccupancy, databaseOccupancy));
        when(courseRepository.findAllWithPrerequisites()).thenReturn(List.of(programming, databases, algebra));

        // When
        List<CourseResponse> result = courseService.getAllCourses();

        // Then
        assertEquals(3, result.size());
        assertEquals(7L, result.get(0).enrolledCount());
        assertEquals(3L, result.get(0).freePlaces());
        assertFalse(result.get(0).full());

        assertEquals(3L, result.get(1).enrolledCount());
        assertEquals(0L, result.get(1).freePlaces());
        assertTrue(result.get(1).full());

        assertEquals(0L, result.get(2).enrolledCount());
        assertEquals(25L, result.get(2).freePlaces());
        assertFalse(result.get(2).full());
    }

    private EnrollmentRepository.CourseOccupancy occupancy(Long courseId, long total) {
        EnrollmentRepository.CourseOccupancy row = mock(EnrollmentRepository.CourseOccupancy.class);
        when(row.getCourseId()).thenReturn(courseId);
        when(row.getTotal()).thenReturn(total);
        return row;
    }
}
