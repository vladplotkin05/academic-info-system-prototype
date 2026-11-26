package sk.tuke.ais.api;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import sk.tuke.ais.service.EnrollmentService;
import sk.tuke.ais.service.TimetableService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/enrollments")
@RequiredArgsConstructor
public class EnrollmentController {

    private final EnrollmentService enrollmentService;
    private final TimetableService timetableService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #request.studentId())")
    public EnrollmentResponse enroll(@Valid @RequestBody EnrollmentRequest request) {
        return enrollmentService.enrollStudent(request.studentId(), request.courseId());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public Map<String, String> unenroll(@RequestParam Long studentId, @RequestParam Long courseId) {
        enrollmentService.unenrollStudent(studentId, courseId);
        return Map.of("message", "Zápis na predmet bol úspešne zrušený.");
    }

    @GetMapping("/{studentId}/timetable")
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<ScheduleUnitResponse> getTimetable(@PathVariable Long studentId) {
        return timetableService.getStudentTimetable(studentId);
    }

    @GetMapping("/{studentId}/courses")
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<EnrolledCourseResponse> getEnrolledCourses(@PathVariable Long studentId) {
        return enrollmentService.getEnrolledCourses(studentId);
    }
}
