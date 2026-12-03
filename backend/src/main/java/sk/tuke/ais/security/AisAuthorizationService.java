package sk.tuke.ais.security;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Component;
import sk.tuke.ais.modules.portal.FinanceRecordRepository;
import sk.tuke.ais.modules.theses.ThesisRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.SubmissionRepository;

import java.util.Set;

@Component("aisAuth")
public class AisAuthorizationService {

    /** Pedagogický a študijný personál (známky, zápisné listy, žiadosti, záverečné práce). Ubytovačka sem nepatrí. */
    private static final Set<String> STAFF_ROLES = Set.of("ROLE_TEACHER", "ROLE_REGISTRAR", "ROLE_ADMIN");
    /** Personál, ktorý spravuje ubytovanie ŠDaJ. */
    private static final Set<String> DORM_STAFF_ROLES = Set.of("ROLE_UBYTOVACKA", "ROLE_ADMIN");

    private final ObjectProvider<SubmissionRepository> submissionRepositoryProvider;
    private final ObjectProvider<NotificationRepository> notificationRepositoryProvider;
    private final ObjectProvider<FinanceRecordRepository> financeRecordRepositoryProvider;
    private final ObjectProvider<ThesisRepository> thesisRepositoryProvider;

    public AisAuthorizationService(
            ObjectProvider<SubmissionRepository> submissionRepositoryProvider,
            ObjectProvider<NotificationRepository> notificationRepositoryProvider,
            ObjectProvider<FinanceRecordRepository> financeRecordRepositoryProvider,
            ObjectProvider<ThesisRepository> thesisRepositoryProvider) {
        this.submissionRepositoryProvider = submissionRepositoryProvider;
        this.notificationRepositoryProvider = notificationRepositoryProvider;
        this.financeRecordRepositoryProvider = financeRecordRepositoryProvider;
        this.thesisRepositoryProvider = thesisRepositoryProvider;
    }

    public boolean isStaff(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        return auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(STAFF_ROLES::contains);
    }

    public boolean isDormStaff(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        return auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(DORM_STAFF_ROLES::contains);
    }

    /** Žiadosti o ubytovanie: vlastné údaje študenta alebo ubytovačka / admin. Vyučujúci ani referentka nie. */
    public boolean isSelfOrDormStaff(Authentication auth, Long targetStudentId) {
        if (isDormStaff(auth)) {
            return true;
        }
        if (targetStudentId == null || auth == null || !auth.isAuthenticated()) {
            return false;
        }
        return auth.getPrincipal() instanceof AisUserPrincipal principal && targetStudentId.equals(principal.studentId());
    }

    public boolean isSelfOrStaff(Authentication auth, Long targetStudentId) {
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        if (isStaff(auth)) {
            return true;
        }
        if (targetStudentId == null) {
            return false;
        }
        if (auth.getPrincipal() instanceof AisUserPrincipal principal) {
            return targetStudentId.equals(principal.studentId());
        }
        return false;
    }

    public Long currentStudentId(Authentication auth) {
        if (auth != null && auth.getPrincipal() instanceof AisUserPrincipal principal) {
            return principal.studentId();
        }
        return null;
    }

    public boolean canAccessSubmission(Authentication auth, Long submissionId) {
        if (isStaff(auth)) {
            return true;
        }
        Long studentId = currentStudentId(auth);
        SubmissionRepository repo = submissionRepositoryProvider.getIfAvailable();
        if (studentId == null || repo == null || submissionId == null) {
            return false;
        }
        return repo.findWithStudentAndCourseById(submissionId)
                .map(s -> studentId.equals(s.getStudent().getId()))
                .orElse(true); // Ak záznam neexistuje, nechá controller vrátiť štandardné 404
    }

    public boolean canModifyNotification(Authentication auth, Long notificationId) {
        if (isStaff(auth)) {
            return true;
        }
        Long studentId = currentStudentId(auth);
        NotificationRepository repo = notificationRepositoryProvider.getIfAvailable();
        if (studentId == null || repo == null || notificationId == null) {
            return false;
        }
        return repo.findById(notificationId)
                .map(n -> studentId.equals(n.getStudent().getId()))
                .orElse(true);
    }

    public boolean canPayFinance(Authentication auth, Long financeRecordId) {
        if (isStaff(auth)) {
            return true;
        }
        Long studentId = currentStudentId(auth);
        FinanceRecordRepository repo = financeRecordRepositoryProvider.getIfAvailable();
        if (studentId == null || repo == null || financeRecordId == null) {
            return false;
        }
        return repo.findById(financeRecordId)
                .map(f -> studentId.equals(f.getStudent().getId()))
                .orElse(true);
    }

    public boolean canSubmitThesis(Authentication auth, Long thesisId) {
        if (isStaff(auth)) {
            return true;
        }
        Long studentId = currentStudentId(auth);
        ThesisRepository repo = thesisRepositoryProvider.getIfAvailable();
        if (studentId == null || repo == null || thesisId == null) {
            return false;
        }
        return repo.findById(thesisId)
                .map(t -> studentId.equals(t.getStudent().getId()))
                .orElse(true);
    }
}
