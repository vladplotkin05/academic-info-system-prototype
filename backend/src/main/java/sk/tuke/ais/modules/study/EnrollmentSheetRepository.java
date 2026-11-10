package sk.tuke.ais.modules.study;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EnrollmentSheetRepository extends JpaRepository<EnrollmentSheet, Long> {

    @EntityGraph(attributePaths = {"student"})
    Optional<EnrollmentSheet> findByStudent_IdAndAcademicYear(Long studentId, String academicYear);

    @EntityGraph(attributePaths = {"student"})
    List<EnrollmentSheet> findAllByOrderByUpdatedAtDesc();
}
