package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class StudentNotFoundException extends DomainException {
    public StudentNotFoundException(Long id) {
        super(HttpStatus.NOT_FOUND, "Študent neexistuje", "Študent s id=%d neexistuje.".formatted(id));
    }
}
