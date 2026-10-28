package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.ScheduleUnitResponse;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.ScheduleUnitRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TimetableService {

    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ScheduleUnitRepository scheduleUnitRepository;

    public List<ScheduleUnitResponse> getStudentTimetable(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new StudentNotFoundException(studentId);
        }

        Set<Long> enrolledCourseIds = enrollmentRepository
                .findCourseIdsByStudentIdAndStatus(studentId, EnrollmentStatus.ENROLLED);
        if (enrolledCourseIds.isEmpty()) {
            return List.of();
        }

        return scheduleUnitRepository.findAllForCourses(enrolledCourseIds).stream()
                .map(ScheduleUnitResponse::from)
                .toList();
    }
}
