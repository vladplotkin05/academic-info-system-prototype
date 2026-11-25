package sk.tuke.ais.api;

import sk.tuke.ais.domain.Submission;

import java.time.Instant;

public record SubmissionMetadataResponse(
        Long id,
        Long studentId,
        String studentName,
        String personalNumber,
        Long courseId,
        String courseCode,
        String courseName,
        String fileName,
        Long fileSizeBytes,
        String assignmentTitle,
        String studentNote,
        Integer awardedPoints,
        String teacherFeedback,
        Instant submittedAt) {

    public static SubmissionMetadataResponse from(Submission s) {
        long size = s.getFileSizeBytes() != null && s.getFileSizeBytes() > 0
                ? s.getFileSizeBytes()
                : (s.getData() != null ? s.getData().length : 0L);
        return new SubmissionMetadataResponse(
                s.getId(),
                s.getStudent().getId(),
                s.getStudent().getFirstName() + " " + s.getStudent().getLastName(),
                s.getStudent().getPersonalNumber(),
                s.getCourse().getId(),
                s.getCourse().getCode(),
                s.getCourse().getName(),
                s.getFileName(),
                size,
                s.getAssignmentTitle() != null ? s.getAssignmentTitle() : "Semestrálne zadanie",
                s.getStudentNote(),
                s.getAwardedPoints(),
                s.getTeacherFeedback(),
                s.getSubmittedAt() != null ? s.getSubmittedAt() : Instant.now()
        );
    }
}
