package sk.tuke.ais.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

/** Spoločný základ doménových chýb. Nesie HTTP status, titulok a voliteľné extra polia. */
public abstract class DomainException extends RuntimeException {

    private final HttpStatus status;
    private final String title;

    protected DomainException(HttpStatus status, String title, String detail) {
        super(detail);
        this.status = status;
        this.title = title;
    }

    public HttpStatus getStatus() { return status; }
    public String getTitle() { return title; }
    public Map<String, Object> getProperties() { return Map.of(); }
}
