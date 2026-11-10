package sk.tuke.ais.modules.portal;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DormitoryApplicationRepository extends JpaRepository<DormitoryApplication, Long> {
    @EntityGraph(attributePaths = {"student"})
    List<DormitoryApplication> findAllByStudent_IdOrderByCreatedAtDesc(Long studentId);

    @EntityGraph(attributePaths = {"student"})
    List<DormitoryApplication> findAllByOrderByPointsCalculatedDesc();
}
