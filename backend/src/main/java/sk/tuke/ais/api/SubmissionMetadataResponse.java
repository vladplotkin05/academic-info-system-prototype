package sk.tuke.ais.api;

import sk.tuke.ais.domain.Submission;

public record SubmissionMetadataResponse(Long id, Long studentId, String studentName, String fileName) {

    public static SubmissionMetadataResponse from(Submission submission) {
        return new SubmissionMetadataResponse(submission.getId(), submission.getStudent().getId(),
                submission.getStudent().getFirstName() + " " + submission.getStudent().getLastName(),
                submission.getFileName());
    }
}
