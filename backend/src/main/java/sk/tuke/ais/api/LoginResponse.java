package sk.tuke.ais.api;

public record LoginResponse(Long studentId, String fullName, String personalNumber, String role) {
}
