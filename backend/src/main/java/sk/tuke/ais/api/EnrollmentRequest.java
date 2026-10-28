package sk.tuke.ais.api;

import jakarta.validation.constraints.NotNull;

public record EnrollmentRequest(@NotNull Long studentId, @NotNull Long courseId) {}
