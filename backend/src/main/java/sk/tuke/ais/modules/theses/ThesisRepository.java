package sk.tuke.ais.modules.theses;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ThesisRepository extends JpaRepository<Thesis, Long> {

    @EntityGraph(attributePaths = {"topic", "student", "supervisor"})
    List<Thesis> findAllByOrderByUpdatedAtDesc();

    @EntityGraph(attributePaths = {"topic", "student", "supervisor"})
    Optional<Thesis> findFirstByStudent_IdOrderByUpdatedAtDesc(Long studentId);

    boolean existsByTopic_Id(Long topicId);
}
