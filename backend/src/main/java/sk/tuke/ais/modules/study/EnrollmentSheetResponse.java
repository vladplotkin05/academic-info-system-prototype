package sk.tuke.ais.modules.study;

import java.time.Instant;
import java.util.List;

public record EnrollmentSheetResponse(
        Long id,
        Long studentId,
        String studentName,
        String personalNumber,
        String studyProgramCode,
        String facultyCode,
        String academicYear,
        int studyYear,
        String status,
        int plannedCredits,
        int earnedCredits,
        double weightedStudyAverage,
        String registrarComment,
        String signedBy,
        Instant signedAt,
        Instant updatedAt,
        List<RegisteredCourseItem> registeredCourses) {

    public record RegisteredCourseItem(
            Long courseId,
            String code,
            String name,
            String type,
            String semester,
            int credits,
            String enrollmentStatus) {}
}
