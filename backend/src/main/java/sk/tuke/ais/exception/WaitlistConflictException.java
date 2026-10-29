package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class WaitlistConflictException extends DomainException {
    public WaitlistConflictException(String detail) {
        super(HttpStatus.CONFLICT, "Náhradnícky zoznam", detail);
    }
}
