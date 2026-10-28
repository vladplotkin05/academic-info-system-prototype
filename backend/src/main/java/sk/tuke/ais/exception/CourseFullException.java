package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class CourseFullException extends DomainException {
    public CourseFullException(String courseCode, int capacity) {
        super(HttpStatus.CONFLICT, "Kapacita predmetu je naplnená",
                "Predmet %s má obsadených všetkých %d miest.".formatted(courseCode, capacity));
    }
}
