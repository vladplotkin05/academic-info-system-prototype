package sk.tuke.ais.api;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import sk.tuke.ais.service.NotificationService;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping("/{studentId}")
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<NotificationResponse> getNotifications(@PathVariable Long studentId) {
        return notificationService.getNotifications(studentId);
    }

    @PutMapping("/{id}/read")
    @PreAuthorize("@aisAuth.canModifyNotification(authentication, #id)")
    public NotificationResponse markAsRead(@PathVariable Long id) {
        return notificationService.markAsRead(id);
    }
}
