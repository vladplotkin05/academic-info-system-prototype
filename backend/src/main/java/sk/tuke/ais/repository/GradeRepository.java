package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import sk.tuke.ais.domain.Grade;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface GradeRepository extends JpaRepository<Grade, Long> {

    List<Grade> findAllByStudent_IdOrderByAcademicYearDescCourse_CodeAsc(Long studentId);

    Optional<Grade> findFirstByStudent_IdAndCourse_IdAndAcademicYear(
            Long studentId, Long courseId, String academicYear);

    Optional<Grade> findFirstByStudent_IdAndCourse_IdOrderByAcademicYearDesc(Long studentId, Long courseId);

    boolean existsByStudent_IdAndCourse_IdAndGradeValueIn(
            Long studentId, Long courseId, Collection<String> passingGrades);

    boolean existsByStudent_IdAndCourse_IdAndAcademicYear(Long studentId, Long courseId, String academicYear);
}
