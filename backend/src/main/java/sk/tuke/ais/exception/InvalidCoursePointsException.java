package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class InvalidCoursePointsException extends DomainException {
    public InvalidCoursePointsException() {
        super(HttpStatus.BAD_REQUEST, "Neplatné rozdelenie bodov",
                "Body za zápočet a skúšku musia mať súčet 100.");
    }
}
