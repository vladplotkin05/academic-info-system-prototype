package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import sk.tuke.ais.domain.ExamEnrollment;

import java.util.Collection;
import java.util.Optional;
import java.util.Set;

public interface ExamEnrollmentRepository extends JpaRepository<ExamEnrollment, Long> {

    boolean existsByStudent_IdAndExam_Id(Long studentId, Long examId);

    Optional<ExamEnrollment> findByStudent_IdAndExam_Id(Long studentId, Long examId);

    @Query("select ee.exam.id from ExamEnrollment ee where ee.student.id = :studentId and ee.exam.id in :examIds")
    Set<Long> findExamIdsByStudentAndExamIds(@Param("studentId") Long studentId,
                                             @Param("examIds") Collection<Long> examIds);
}
