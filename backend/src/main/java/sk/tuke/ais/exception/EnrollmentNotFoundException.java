package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class EnrollmentNotFoundException extends DomainException {
    public EnrollmentNotFoundException(Long studentId, Long courseId) {
        super(HttpStatus.NOT_FOUND, "Zápis neexistuje",
                "Študent %d nemá aktívny zápis na predmet %d.".formatted(studentId, courseId));
    }
}
