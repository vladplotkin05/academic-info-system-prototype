package sk.tuke.ais.modules.portal;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FinanceRecordRepository extends JpaRepository<FinanceRecord, Long> {
    @EntityGraph(attributePaths = {"student"})
    List<FinanceRecord> findAllByStudent_IdOrderByDueDateDesc(Long studentId);

    @EntityGraph(attributePaths = {"student"})
    List<FinanceRecord> findAllByOrderByDueDateDesc();
}
