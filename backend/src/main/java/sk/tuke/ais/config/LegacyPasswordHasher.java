package sk.tuke.ais.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.repository.StudentRepository;

import java.util.regex.Pattern;

/** Converts passwords written before BCrypt was enabled, without changing their value. */
@Component
@RequiredArgsConstructor
@Slf4j
public class LegacyPasswordHasher implements ApplicationRunner {

    private static final Pattern BCRYPT_HASH = Pattern.compile("^\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}$");

    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int migrated = 0;
        for (Student student : studentRepository.findAll()) {
            String storedPassword = student.getPassword();
            if (storedPassword != null && !BCRYPT_HASH.matcher(storedPassword).matches()) {
                student.setPassword(passwordEncoder.encode(storedPassword));
                migrated++;
            }
        }
        if (migrated > 0) {
            log.info("Zahešované heslá {} existujúcich študentov.", migrated);
        }
    }
}
