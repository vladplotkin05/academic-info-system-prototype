package sk.tuke.ais.security;

import java.security.Principal;

public record AisUserPrincipal(
        Long studentId,
        String personalNumber,
        String role) implements Principal {

    @Override
    public String getName() {
        return personalNumber;
    }
}
