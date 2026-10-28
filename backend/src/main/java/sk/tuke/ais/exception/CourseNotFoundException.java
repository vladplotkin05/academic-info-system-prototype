package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class CourseNotFoundException extends DomainException {
    public CourseNotFoundException(Long id) {
        super(HttpStatus.NOT_FOUND, "Predmet neexistuje", "Predmet s id=%d neexistuje.".formatted(id));
    }
}
