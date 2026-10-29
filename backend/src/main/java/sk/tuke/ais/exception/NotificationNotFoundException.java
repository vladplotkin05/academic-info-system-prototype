package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

public class NotificationNotFoundException extends DomainException {
    public NotificationNotFoundException(Long id) {
        super(HttpStatus.NOT_FOUND, "Upozornenie neexistuje", "Upozornenie s id=%d neexistuje.".formatted(id));
    }
}
