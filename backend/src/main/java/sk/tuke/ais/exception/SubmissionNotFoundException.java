package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class SubmissionNotFoundException extends DomainException {
    public SubmissionNotFoundException(Long id) {
        super(HttpStatus.NOT_FOUND, "Odovzdané zadanie neexistuje",
                "Odovzdané zadanie s id=%d neexistuje.".formatted(id));
    }
}
