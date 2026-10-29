package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class CourseCodeConflictException extends DomainException {
    public CourseCodeConflictException(String code) {
        super(HttpStatus.CONFLICT, "Kód predmetu už existuje",
                "Predmet s kódom %s už existuje.".formatted(code));
    }
}
