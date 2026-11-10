package sk.tuke.ais.modules.portal;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseSurveyRepository extends JpaRepository<CourseSurvey, Long> {
    @EntityGraph(attributePaths = {"course", "student"})
    List<CourseSurvey> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"course", "student"})
    List<CourseSurvey> findAllByStudent_IdOrderByCreatedAtDesc(Long studentId);

    boolean existsByStudent_IdAndCourse_IdAndAcademicYear(Long studentId, Long courseId, String academicYear);
}
