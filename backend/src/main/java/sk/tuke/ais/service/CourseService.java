package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.CourseResponse;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CourseService {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    /** Zoznam predmetov s aktuálnou obsadenosťou, vždy 2 dotazy bez ohľadu na počet predmetov. */
    public List<CourseResponse> getAllCourses() {
        Map<Long, Long> occupancy = new HashMap<>();
        enrollmentRepository.countByCourse(EnrollmentStatus.ENROLLED)
                .forEach(row -> occupancy.put(row.getCourseId(), row.getTotal()));

        return courseRepository.findAllWithPrerequisites().stream()
                .map(course -> CourseResponse.of(course, occupancy.getOrDefault(course.getId(), 0L)))
                .toList();
    }
}
