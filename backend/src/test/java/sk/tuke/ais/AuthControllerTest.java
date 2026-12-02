package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import sk.tuke.ais.api.AuthController;
import sk.tuke.ais.api.LoginRequest;
import sk.tuke.ais.api.LoginResponse;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.security.AisUserPrincipal;
import sk.tuke.ais.security.JwtService;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private StudentRepository studentRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final JwtService jwtService = new JwtService("test-jwt-secret-key-for-auth-controller", 3600);

    @Test
    void login_whenPasswordMatchesBcryptHash_returnsStudentSessionDataAndValidJwt() {
        // Given
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", passwordEncoder.encode("heslo123"));
        student.setId(1L);
        when(studentRepository.findByPersonalNumber("AIS2026001")).thenReturn(Optional.of(student));
        AuthController controller = new AuthController(studentRepository, passwordEncoder, jwtService);

        // When
        ResponseEntity<?> response = controller.login(new LoginRequest("AIS2026001", "heslo123"));

        // Then
        assertEquals(HttpStatus.OK, response.getStatusCode());
        LoginResponse body = assertInstanceOf(LoginResponse.class, response.getBody());
        assertEquals(1L, body.studentId());
        assertEquals("Jana Uhliarová", body.fullName());
        assertEquals("AIS2026001", body.personalNumber());
        assertEquals("STUDENT", body.role());
        assertNotNull(body.token());

        Optional<AisUserPrincipal> parsed = jwtService.parseAndValidate(body.token());
        assertTrue(parsed.isPresent());
        assertEquals(1L, parsed.get().studentId());
        assertEquals("AIS2026001", parsed.get().personalNumber());
        assertEquals("STUDENT", parsed.get().role());
    }

    @Test
    void login_whenPasswordDoesNotMatch_returns401ProblemDetail() {
        // Given
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", passwordEncoder.encode("heslo123"));
        when(studentRepository.findByPersonalNumber("AIS2026001")).thenReturn(Optional.of(student));
        AuthController controller = new AuthController(studentRepository, passwordEncoder, jwtService);

        // When
        ResponseEntity<?> response = controller.login(new LoginRequest("AIS2026001", "incorrect"));

        // Then
        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        ProblemDetail body = assertInstanceOf(ProblemDetail.class, response.getBody());
        assertEquals(401, body.getStatus());
        assertEquals("Prihlásenie zlyhalo", body.getTitle());
    }

    @Test
    void currentUser_whenPrincipalExists_returnsSessionDataWithoutToken() {
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", passwordEncoder.encode("heslo123"));
        student.setId(1L);
        when(studentRepository.findById(1L)).thenReturn(Optional.of(student));
        AuthController controller = new AuthController(studentRepository, passwordEncoder, jwtService);
        var authentication = new UsernamePasswordAuthenticationToken(
                new AisUserPrincipal(1L, "AIS2026001", "STUDENT"), null);

        ResponseEntity<?> response = controller.currentUser(authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        LoginResponse body = assertInstanceOf(LoginResponse.class, response.getBody());
        assertEquals("STUDENT", body.role());
        assertEquals("AIS2026001", body.personalNumber());
        assertNull(body.token());
    }
}
