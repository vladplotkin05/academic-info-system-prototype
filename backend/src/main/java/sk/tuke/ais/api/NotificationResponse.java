package sk.tuke.ais.api;

import sk.tuke.ais.domain.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(Long id, String message, boolean isRead, LocalDateTime createdAt) {

    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(notification.getId(), notification.getMessage(),
                notification.isRead(), notification.getCreatedAt());
    }
}
