package sk.tuke.ais.modules.organization;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudyProgramRepository extends JpaRepository<StudyProgram, Long> {
    @EntityGraph(attributePaths = {"faculty"})
    List<StudyProgram> findAllByOrderByCodeAsc();

    Optional<StudyProgram> findByCode(String code);
}
