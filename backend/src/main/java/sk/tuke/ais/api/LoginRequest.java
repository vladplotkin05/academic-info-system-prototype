package sk.tuke.ais.api;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        String username,
        String personalNumber,
        @NotBlank String password) {

    public LoginRequest(String username, String password) {
        this(username, username, password);
    }

    public String resolvedLogin() {
        if (username != null && !username.isBlank()) {
            return username;
        }
        return personalNumber;
    }
}
