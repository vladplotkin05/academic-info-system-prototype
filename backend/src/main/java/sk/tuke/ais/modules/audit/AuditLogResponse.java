package sk.tuke.ais.modules.audit;

import java.time.Instant;

public record AuditLogResponse(
        Long id,
        String actorUsername,
        String actorRole,
        String action,
        String entityType,
        String entityId,
        String details,
        String reason,
        Instant createdAt) {

    public static AuditLogResponse from(AuditLog log) {
        return new AuditLogResponse(
                log.getId(),
                log.getActorUsername(),
                log.getActorRole(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDetails(),
                log.getReason(),
                log.getCreatedAt()
        );
    }
}
