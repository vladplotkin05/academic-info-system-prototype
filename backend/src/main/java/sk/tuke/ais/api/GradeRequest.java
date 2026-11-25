package sk.tuke.ais.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * Zápis hodnotenia vyučujúcim.
 * Buď sa pošle priamo {@code percentage} (0 – 100), alebo rozpis
 * {@code zapocetPoints} (0 – 40) + {@code skuskaPoints} (0 – 60) / {@code zapocetOnly}.
 */
public record GradeRequest(
        @NotNull Long studentId,
        @NotNull Long courseId,
        @Min(0) @Max(100) Integer percentage,
        @NotNull @Pattern(regexp = "\\d{4}/\\d{4}") String academicYear,
        @Min(0) @Max(40) Integer zapocetPoints,
        @Min(0) @Max(60) Integer skuskaPoints,
        Boolean zapocetOnly) {

    public GradeRequest(Long studentId, Long courseId, Integer percentage, String academicYear) {
        this(studentId, courseId, percentage, academicYear, null, null, null);
    }
}
