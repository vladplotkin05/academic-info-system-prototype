package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class CourseCapacityBelowOccupancyException extends DomainException {
    public CourseCapacityBelowOccupancyException(String courseCode, long occupiedPlaces) {
        super(HttpStatus.CONFLICT, "Kapacitu nemožno znížiť",
                "Predmet %s má aktuálne %d zapísaných študentov; kapacita musí byť aspoň takáto."
                        .formatted(courseCode, occupiedPlaces));
    }
}
