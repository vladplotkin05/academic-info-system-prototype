package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.CourseRequest;
import sk.tuke.ais.api.CourseResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.exception.CourseCodeConflictException;
import sk.tuke.ais.exception.CourseCapacityBelowOccupancyException;
import sk.tuke.ais.exception.CourseInUseException;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.InvalidCoursePointsException;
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

    @Transactional
    public CourseResponse createCourse(CourseRequest request) {
        validatePoints(request);
        if (courseRepository.findByCode(request.code()).isPresent()) {
            throw new CourseCodeConflictException(request.code());
        }
        Course course = new Course(request.code(), request.name(), request.credits(), request.capacity());
        course.setType(request.type());
        course.setSemester(request.semester());
        course.setMidtermMaxPoints(request.midtermMaxPoints());
        course.setFinalExamMaxPoints(request.finalExamMaxPoints());
        Course saved = courseRepository.save(course);
        return CourseResponse.of(saved, 0);
    }

    @Transactional
    public CourseResponse updateCourse(Long id, CourseRequest request) {
        validatePoints(request);
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new CourseNotFoundException(id));
        if (courseRepository.existsByCodeAndIdNot(request.code(), id)) {
            throw new CourseCodeConflictException(request.code());
        }
        long occupied = enrollmentRepository.countByCourseIdAndStatus(id, EnrollmentStatus.ENROLLED);
        if (request.capacity() < occupied) {
            throw new CourseCapacityBelowOccupancyException(course.getCode(), occupied);
        }

        course.setCode(request.code());
        course.setName(request.name());
        course.setType(request.type());
        course.setSemester(request.semester());
        course.setCredits(request.credits());
        course.setCapacity(request.capacity());
        course.setMidtermMaxPoints(request.midtermMaxPoints());
        course.setFinalExamMaxPoints(request.finalExamMaxPoints());
        return CourseResponse.of(courseRepository.save(course), occupied);
    }

    private void validatePoints(CourseRequest request) {
        if (request.midtermMaxPoints() + request.finalExamMaxPoints() != 100) {
            throw new InvalidCoursePointsException();
        }
    }

    @Transactional
    public void deleteCourse(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new CourseNotFoundException(id));
        if (enrollmentRepository.existsByCourseId(id) || courseRepository.existsByPrerequisites_Id(id)) {
            throw new CourseInUseException(course.getCode());
        }

        // Uvoľni riadky tejto strany M:N väzby pred odstránením kurzu.
        course.getPrerequisites().clear();
        courseRepository.flush();
        courseRepository.delete(course);
    }
}
