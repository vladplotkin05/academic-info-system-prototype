package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.StudentRole;
import sk.tuke.ais.security.AisUserPrincipal;
import sk.tuke.ais.security.JwtService;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    @Test
    void generateAndValidateToken_roundTripsPrincipalClaims() {
        JwtService jwtService = new JwtService("super-secret-jwt-key-123", 3600);
        Student teacher = new Student("TEACHER", "Peter", "Skúšobný", "hash");
        teacher.setId(8L);
        teacher.setRole(StudentRole.TEACHER);

        String token = jwtService.generateToken(teacher);
        Optional<AisUserPrincipal> parsed = jwtService.parseAndValidate(token);

        assertTrue(parsed.isPresent());
        assertEquals(8L, parsed.get().studentId());
        assertEquals("TEACHER", parsed.get().personalNumber());
        assertEquals("TEACHER", parsed.get().role());
    }

    @Test
    void parseAndValidate_rejectsTamperedTokenAndWrongSecret() {
        JwtService signer = new JwtService("secret-A", 3600);
        JwtService verifierOther = new JwtService("secret-B", 3600);

        String token = signer.generateToken(1L, "AIS2026001", "STUDENT");
        assertTrue(verifierOther.parseAndValidate(token).isEmpty());

        String[] parts = token.split("\\.");
        String tampered = parts[0] + "." + parts[1] + ".tamperedSignatureValue";
        assertTrue(signer.parseAndValidate(tampered).isEmpty());
        assertTrue(signer.parseAndValidate("not.a.jwt.token").isEmpty());
    }
}
