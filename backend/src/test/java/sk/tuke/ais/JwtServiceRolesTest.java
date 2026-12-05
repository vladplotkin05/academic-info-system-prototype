package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import sk.tuke.ais.security.AisUserPrincipal;
import sk.tuke.ais.security.JwtService;

import java.util.Base64;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceRolesTest {

    private final JwtService jwt = new JwtService("unit-test-secret-0123456789", 3600);

    @ParameterizedTest(name = "token pre rolu {0} sa overí s rovnakou rolou")
    @ValueSource(strings = {"STUDENT", "TEACHER", "REGISTRAR", "UBYTOVACKA", "ADMIN"})
    void roundTripPreservesRole(String role) {
        Optional<AisUserPrincipal> parsed = jwt.parseAndValidate(jwt.generateToken(42L, "USER-" + role, role));
        assertTrue(parsed.isPresent());
        assertEquals(42L, parsed.get().studentId());
        assertEquals("USER-" + role, parsed.get().personalNumber());
        assertEquals(role, parsed.get().role());
    }

    @ParameterizedTest(name = "nezmyselný token \"{0}\" sa odmietne")
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "abc", "a.b", "a.b.c.d", "e30.e30.e30"})
    void rejectsMalformedTokens(String token) {
        assertTrue(jwt.parseAndValidate(token).isEmpty());
    }

    @Test
    void rejectsRoleEscalationInPayload() {
        String token = jwt.generateToken(1L, "AIS2026001", "STUDENT");
        String[] parts = token.split("\\.");
        String payload = new String(Base64.getUrlDecoder().decode(parts[1])).replace("\"STUDENT\"", "\"ADMIN\"");
        String forged = parts[0] + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes()) + "." + parts[2];
        assertTrue(jwt.parseAndValidate(forged).isEmpty());
    }

    @Test
    void rejectsTokenSignedWithOtherSecret() {
        String token = new JwtService("iny-kluc", 3600).generateToken(1L, "AIS2026001", "ADMIN");
        assertTrue(jwt.parseAndValidate(token).isEmpty());
    }
}
