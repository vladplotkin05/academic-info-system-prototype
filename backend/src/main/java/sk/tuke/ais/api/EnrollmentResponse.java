package sk.tuke.ais.api;

import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;

import java.time.Instant;

public record EnrollmentResponse(
        Long id, Long studentId, Long courseId, String courseCode, String courseName,
        EnrollmentStatus status, Instant enrolledAt) {

    public static EnrollmentResponse from(Enrollment e) {
        return new EnrollmentResponse(
                e.getId(), e.getStudent().getId(), e.getCourse().getId(),
                e.getCourse().getCode(), e.getCourse().getName(),
                e.getStatus(), e.getEnrolledAt());
    }
}
