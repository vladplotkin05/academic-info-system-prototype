package sk.tuke.ais.modules.audit;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    @Transactional
    public void record(String actorUsername, String actorRole, String action,
                       String entityType, String entityId, String details, String reason) {
        auditLogRepository.save(new AuditLog(
                actorUsername == null || actorUsername.isBlank() ? "SYSTEM" : actorUsername,
                actorRole == null || actorRole.isBlank() ? "SYSTEM" : actorRole,
                action, entityType, entityId, details, reason));
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getRecentLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc().stream()
                .map(AuditLogResponse::from)
                .toList();
    }
}
