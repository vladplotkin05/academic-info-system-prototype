package sk.tuke.ais.modules.portal;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Collection;

public interface DormitoryApplicationRepository extends JpaRepository<DormitoryApplication, Long> {
    @EntityGraph(attributePaths = {"student"})
    List<DormitoryApplication> findAllByStudent_IdOrderByCreatedAtDesc(Long studentId);

    @EntityGraph(attributePaths = {"student"})
    List<DormitoryApplication> findAllByOrderByPointsCalculatedDesc();

    long countByAssignedRoomIgnoreCaseAndStatusInAndIdNot(String assignedRoom, Collection<String> statuses, Long id);

    java.util.Optional<DormitoryApplication> findFirstByStudent_IdAndAcademicYearAndStatusInOrderByCreatedAtDesc(
            Long studentId, String academicYear, Collection<String> statuses);
}
