package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class ExamNotFoundException extends DomainException {
    public ExamNotFoundException(Long examId) {
        super(HttpStatus.NOT_FOUND, "Skúškový termín neexistuje",
                "Skúškový termín s id=%d neexistuje.".formatted(examId));
    }
}
