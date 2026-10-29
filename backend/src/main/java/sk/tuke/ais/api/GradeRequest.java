package sk.tuke.ais.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record GradeRequest(
        @NotNull Long studentId,
        @NotNull Long courseId,
        @NotBlank @Pattern(regexp = "A|B|C|D|E|FX") String gradeValue,
        @NotBlank @Pattern(regexp = "\\d{4}/\\d{4}") String academicYear) {
}
