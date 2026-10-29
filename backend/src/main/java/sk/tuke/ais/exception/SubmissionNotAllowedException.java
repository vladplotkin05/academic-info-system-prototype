package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class SubmissionNotAllowedException extends DomainException {
    public SubmissionNotAllowedException() {
        super(HttpStatus.CONFLICT, "Odovzdanie nie je povolené",
                "Odovzdať zadanie môžete len na predmet, na ktorý ste aktuálne zapísaný.");
    }
}
