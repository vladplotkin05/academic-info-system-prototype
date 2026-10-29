package sk.tuke.ais.api;

import jakarta.validation.constraints.NotNull;

public record WaitlistRequest(@NotNull Long studentId, @NotNull Long courseId) {
}
