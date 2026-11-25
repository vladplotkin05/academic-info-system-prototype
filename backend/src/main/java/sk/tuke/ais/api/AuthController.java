package sk.tuke.ais.api;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.repository.StudentRepository;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;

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

        String baseName = student.getFirstName() + " " + student.getLastName();
        String titles = student.getTitles();
        String fullName = baseName;
        if (titles != null && !titles.isBlank()) {
            if (titles.contains(",")) {
                String[] parts = titles.split(",", 2);
                fullName = parts[0].trim() + " " + baseName + ", " + parts[1].trim();
            } else {
                fullName = titles.trim() + " " + baseName;
            }
        }

        return ResponseEntity.ok(new LoginResponse(
                student.getId(),
                fullName,
                student.getPersonalNumber(),
                student.getRole().name(),
                student.getFacultyCode() != null ? student.getFacultyCode() : "FEI",
                student.getStudyProgramCode() != null ? student.getStudyProgramCode() : "INFORMATIKA-ING",
                student.getStudyYear() != null ? student.getStudyYear() : 1,
                titles));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout() {
        return ResponseEntity.ok(Map.of("message", "Odhlásenie úspešné"));
    }
}
