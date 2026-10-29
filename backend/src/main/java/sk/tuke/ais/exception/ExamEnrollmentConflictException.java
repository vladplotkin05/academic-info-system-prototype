package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class ExamEnrollmentConflictException extends DomainException {
    public ExamEnrollmentConflictException(String detail) {
        super(HttpStatus.CONFLICT, "Zápis na skúšku nie je možný", detail);
    }
}
