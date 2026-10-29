package sk.tuke.ais.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record ExamRequest(
        @NotNull Long courseId,
        @NotNull LocalDateTime dateTime,
        @NotBlank @Size(max = 50) String room,
        @Min(1) @Max(1000) int capacity) {
}
