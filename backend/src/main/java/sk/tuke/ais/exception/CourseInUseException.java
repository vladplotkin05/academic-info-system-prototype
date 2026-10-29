package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class CourseInUseException extends DomainException {
    public CourseInUseException(String code) {
        super(HttpStatus.CONFLICT, "Predmet sa nedá vymazať",
                "Predmet %s má existujúce zápisy študentov alebo je prerekvizitou iného predmetu."
                        .formatted(code));
    }
}
