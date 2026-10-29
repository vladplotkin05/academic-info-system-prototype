package sk.tuke.ais.api;

import jakarta.validation.constraints.NotNull;

public record ExamEnrollmentRequest(@NotNull Long studentId) {
}
