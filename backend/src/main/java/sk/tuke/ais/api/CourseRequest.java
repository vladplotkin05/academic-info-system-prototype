package sk.tuke.ais.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CourseRequest(
        @NotBlank @Size(max = 20) @Pattern(regexp = "[A-Za-z0-9_-]+") String code,
        @NotBlank @Size(max = 255) String name,
        @NotBlank @Pattern(regexp = "Povinné|Povinne voliteľné|Výberové") String type,
        @NotBlank @Pattern(regexp = "Zimný semester|Letný semester") String semester,
        @Min(1) @Max(60) int credits,
        @Min(1) @Max(1000) int capacity,
        @NotNull @Min(0) @Max(100) Integer midtermMaxPoints,
        @NotNull @Min(0) @Max(100) Integer finalExamMaxPoints) {
}
