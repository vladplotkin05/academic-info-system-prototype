package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import sk.tuke.ais.domain.Waitlist;

import java.util.List;
import java.util.Optional;

public interface WaitlistRepository extends JpaRepository<Waitlist, Long> {

    List<Waitlist> findAllByCourse_IdOrderByTimestampAsc(Long courseId);

    Optional<Waitlist> findByStudent_IdAndCourse_Id(Long studentId, Long courseId);
}
