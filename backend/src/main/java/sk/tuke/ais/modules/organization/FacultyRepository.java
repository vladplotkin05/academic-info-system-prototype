package sk.tuke.ais.modules.organization;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FacultyRepository extends JpaRepository<Faculty, Long> {
    @EntityGraph(attributePaths = {"university"})
    List<Faculty> findAllByOrderByCodeAsc();

    Optional<Faculty> findByCode(String code);
}
