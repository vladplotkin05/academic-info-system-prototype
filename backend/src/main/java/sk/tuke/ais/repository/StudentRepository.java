package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import sk.tuke.ais.domain.Student;

import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByPersonalNumber(String personalNumber);
}
