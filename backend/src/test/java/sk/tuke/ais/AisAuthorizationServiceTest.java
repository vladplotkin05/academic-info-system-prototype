package sk.tuke.ais;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import sk.tuke.ais.security.AisAuthorizationService;
import sk.tuke.ais.security.AisUserPrincipal;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

/** Kto je „personál“ (známky, žiadosti) a kto „personál ubytovania“ — ubytovačka nesmie vidieť študijné dáta a naopak. */
class AisAuthorizationServiceTest {

    private AisAuthorizationService auth;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        auth = new AisAuthorizationService(mock(ObjectProvider.class), mock(ObjectProvider.class),
                mock(ObjectProvider.class), mock(ObjectProvider.class));
    }

    private static Authentication login(long id, String role) {
        AisUserPrincipal principal = new AisUserPrincipal(id, role.equals("STUDENT") ? "AIS2026001" : role, role);
        return new UsernamePasswordAuthenticationToken(principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + role)));
    }

    @ParameterizedTest(name = "{0}: personál = {1}")
    @CsvSource({"STUDENT, false", "TEACHER, true", "REGISTRAR, true", "UBYTOVACKA, false", "ADMIN, true"})
    void isStaff(String role, boolean expected) {
        assertEquals(expected, auth.isStaff(login(9, role)));
    }

    @ParameterizedTest(name = "{0}: personál ubytovania = {1}")
    @CsvSource({"STUDENT, false", "TEACHER, false", "REGISTRAR, false", "UBYTOVACKA, true", "ADMIN, true"})
    void isDormStaff(String role, boolean expected) {
        assertEquals(expected, auth.isDormStaff(login(9, role)));
    }

    @ParameterizedTest(name = "{0} k cudzím študijným dátam: {1}")
    @CsvSource({"STUDENT, false", "TEACHER, true", "REGISTRAR, true", "UBYTOVACKA, false", "ADMIN, true"})
    void isSelfOrStaff_foreignStudent(String role, boolean expected) {
        assertEquals(expected, auth.isSelfOrStaff(login(9, role), 1L));
    }

    @ParameterizedTest(name = "{0} k cudzej žiadosti o ubytovanie: {1}")
    @CsvSource({"STUDENT, false", "TEACHER, false", "REGISTRAR, false", "UBYTOVACKA, true", "ADMIN, true"})
    void isSelfOrDormStaff_foreignStudent(String role, boolean expected) {
        assertEquals(expected, auth.isSelfOrDormStaff(login(9, role), 1L));
    }

    @Test
    void studentHasAccessToOwnData() {
        Authentication student = login(1, "STUDENT");
        assertTrue(auth.isSelfOrStaff(student, 1L));
        assertTrue(auth.isSelfOrDormStaff(student, 1L));
        assertEquals(1L, auth.currentStudentId(student));
    }

    @Test
    void studentWithoutTargetIdHasNoAccess() {
        Authentication student = login(1, "STUDENT");
        assertFalse(auth.isSelfOrStaff(student, null));
        assertFalse(auth.isSelfOrDormStaff(student, null));
    }

    @Test
    void anonymousHasNoAccess() {
        assertFalse(auth.isStaff(null));
        assertFalse(auth.isDormStaff(null));
        assertFalse(auth.isSelfOrStaff(null, 1L));
        assertFalse(auth.isSelfOrDormStaff(null, 1L));
        assertNull(auth.currentStudentId(null));
    }

    @Test
    void unauthenticatedTokenIsNotStaff() {
        Authentication token = new UsernamePasswordAuthenticationToken("ADMIN", "x");
        assertFalse(token.isAuthenticated());
        assertFalse(auth.isStaff(token));
        assertFalse(auth.isDormStaff(token));
    }
}
