package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class InvalidSubmissionException extends DomainException {
    public InvalidSubmissionException(String detail) {
        super(HttpStatus.BAD_REQUEST, "Neplatné odovzdanie", detail);
    }
}
