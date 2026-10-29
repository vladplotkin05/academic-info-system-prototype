package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.NotificationResponse;
import sk.tuke.ais.domain.Notification;
import sk.tuke.ais.exception.NotificationNotFoundException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final StudentRepository studentRepository;

    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotifications(Long studentId) {
        if (!studentRepository.existsById(studentId)) throw new StudentNotFoundException(studentId);
        return notificationRepository.findAllByStudent_IdOrderByCreatedAtDesc(studentId)
                .stream().map(NotificationResponse::from).toList();
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new NotificationNotFoundException(notificationId));
        notification.markAsRead();
        return NotificationResponse.from(notification);
    }
}
