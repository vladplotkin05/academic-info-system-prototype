package sk.tuke.ais.modules.organization;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UniversityRepository extends JpaRepository<University, Long> {
    Optional<University> findFirstByOrderByIdAsc();
}
