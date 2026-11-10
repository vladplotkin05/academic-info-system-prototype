package sk.tuke.ais.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record GradeRequest(
        @NotNull Long studentId,
        @NotNull Long courseId,
        @NotNull @Min(0) @Max(100) Integer percentage,
        @NotNull @Pattern(regexp = "\\d{4}/\\d{4}") String academicYear) {
}
