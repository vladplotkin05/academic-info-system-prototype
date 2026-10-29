package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import sk.tuke.ais.domain.Notification;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findAllByStudent_IdOrderByCreatedAtDesc(Long studentId);

    long countByStudent_IdAndIsReadFalse(Long studentId);

    Optional<Notification> findByIdAndStudent_Id(Long id, Long studentId);
}
