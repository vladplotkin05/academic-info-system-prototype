package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;

public class PrerequisiteNotMetException extends DomainException {

    private final List<String> missing;

    public PrerequisiteNotMetException(String courseCode, List<String> missing) {
        super(HttpStatus.BAD_REQUEST, "Prerekvizita nie je splnená",
                "Predmet %s vyžaduje úspešné absolvovanie predmetov: %s."
                        .formatted(courseCode, String.join(", ", missing)));
        this.missing = missing;
    }

    @Override
    public Map<String, Object> getProperties() {
        return Map.of("missingPrerequisites", missing);
    }
}
