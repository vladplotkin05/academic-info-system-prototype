package sk.tuke.ais.api;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.security.AisUserPrincipal;
import sk.tuke.ais.security.JwtService;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        String login = request.resolvedLogin();
        Student student = (login == null || login.isBlank())
                ? null
                : studentRepository.findByPersonalNumber(login).orElse(null);
        if (student == null || !passwordEncoder.matches(request.password(), student.getPassword())) {
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                    HttpStatus.UNAUTHORIZED, "Osobné číslo alebo heslo nie je správne.");
            problem.setTitle("Prihlásenie zlyhalo");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(problem);
        }

        String fullName = formatFullName(student);
        String token = jwtService.generateToken(student);

        return ResponseEntity.ok(new LoginResponse(
                student.getId(),
                fullName,
                student.getPersonalNumber(),
                student.getRole().name(),
                student.getFacultyCode() != null ? student.getFacultyCode() : "FEI",
                student.getStudyProgramCode() != null ? student.getStudyProgramCode() : "INFORMATIKA-ING",
                student.getStudyYear() != null ? student.getStudyYear() : 1,
                student.getTitles(),
                token));
    }

    @GetMapping("/me")
    public ResponseEntity<?> currentUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof AisUserPrincipal principal)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return studentRepository.findById(principal.studentId())
                .<ResponseEntity<?>>map(student -> ResponseEntity.ok(new LoginResponse(
                        student.getId(),
                        formatFullName(student),
                        student.getPersonalNumber(),
                        student.getRole().name(),
                        student.getFacultyCode() != null ? student.getFacultyCode() : "FEI",
                        student.getStudyProgramCode() != null ? student.getStudyProgramCode() : "INFORMATIKA-ING",
                        student.getStudyYear() != null ? student.getStudyYear() : 1,
                        student.getTitles(),
                        null)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout() {
        return ResponseEntity.ok(Map.of("message", "Odhlásenie úspešné"));
    }

    private static String formatFullName(Student student) {
        String baseName = student.getFirstName() + " " + student.getLastName();
        String titles = student.getTitles();
        if (titles == null || titles.isBlank()) {
            return baseName;
        }
        if (titles.contains(",")) {
            String[] parts = titles.split(",", 2);
            return parts[0].trim() + " " + baseName + ", " + parts[1].trim();
        }
        return titles.trim() + " " + baseName;
    }
}
