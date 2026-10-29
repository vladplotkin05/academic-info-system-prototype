package sk.tuke.ais.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import sk.tuke.ais.domain.Exam;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ExamRepository extends JpaRepository<Exam, Long> {

    List<Exam> findAllByCourse_IdInOrderByDateTimeAsc(Collection<Long> courseIds);

    List<Exam> findAllByOrderByDateTimeAsc();

    boolean existsByCourse_IdAndDateTimeAndRoom(Long courseId, LocalDateTime dateTime, String room);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Exam e join fetch e.course where e.id = :examId")
    Optional<Exam> findByIdForUpdate(@Param("examId") Long examId);
}
