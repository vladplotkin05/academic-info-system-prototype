package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;
import sk.tuke.ais.domain.EnrollmentStatus;

public class AlreadyEnrolledException extends DomainException {
    public AlreadyEnrolledException(String courseCode, EnrollmentStatus status) {
        super(HttpStatus.CONFLICT, "Predmet je už zapísaný",
                status == EnrollmentStatus.COMPLETED
                        ? "Predmet %s už máte úspešne absolvovaný.".formatted(courseCode)
                        : "Na predmet %s ste už zapísaný.".formatted(courseCode));
    }
}
