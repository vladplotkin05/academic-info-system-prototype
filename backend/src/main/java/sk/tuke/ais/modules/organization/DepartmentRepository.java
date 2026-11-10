package sk.tuke.ais.modules.organization;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    @EntityGraph(attributePaths = {"faculty"})
    List<Department> findAllByOrderByCodeAsc();

    Optional<Department> findByCode(String code);
}
