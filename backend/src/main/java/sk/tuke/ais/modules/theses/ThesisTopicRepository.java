package sk.tuke.ais.modules.theses;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ThesisTopicRepository extends JpaRepository<ThesisTopic, Long> {

    @EntityGraph(attributePaths = {"supervisor"})
    List<ThesisTopic> findAllByOrderByCreatedAtDesc();
}
