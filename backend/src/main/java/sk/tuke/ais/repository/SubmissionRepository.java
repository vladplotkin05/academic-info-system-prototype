package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import sk.tuke.ais.domain.Submission;

import java.util.List;
import java.util.Optional;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    @EntityGraph(attributePaths = {"student", "course"})
    List<Submission> findAllByOrderByIdDesc();

    @EntityGraph(attributePaths = {"student", "course"})
    List<Submission> findAllByCourse_IdOrderByIdDesc(Long courseId);

    @EntityGraph(attributePaths = {"student", "course"})
    List<Submission> findAllByStudent_IdOrderByIdDesc(Long studentId);

    @EntityGraph(attributePaths = {"student", "course"})
    Optional<Submission> findWithStudentAndCourseById(Long id);
}
