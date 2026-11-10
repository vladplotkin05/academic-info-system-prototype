package sk.tuke.ais.modules.theses;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.domain.Notification;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.DomainException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ThesisService {

    private final ThesisTopicRepository topicRepository;
    private final ThesisRepository thesisRepository;
    private final StudentRepository studentRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public List<ThesisTopicDto> getTopics() {
        return topicRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ThesisTopicDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ThesisDto> getAllTheses() {
        return thesisRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(ThesisDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ThesisDto getStudentThesis(Long studentId) {
        return thesisRepository.findFirstByStudent_IdOrderByUpdatedAtDesc(studentId)
                .map(ThesisDto::from)
                .orElse(null);
    }

    @Transactional
    public ThesisTopicDto createTopic(CreateTopicRequest request) {
        Student supervisor = studentRepository.findById(request.supervisorId())
                .orElseThrow(() -> new StudentNotFoundException(request.supervisorId()));

        ThesisTopic topic = topicRepository.save(new ThesisTopic(
                request.titleSk(),
                request.titleEn(),
                request.description(),
                request.thesisType(),
                request.programCode(),
                request.departmentCode(),
                supervisor,
                "ZVEREJNENA"
        ));

        auditLogService.record(supervisor.getPersonalNumber(), supervisor.getRole().name(),
                "CREATE_THESIS_TOPIC", "ThesisTopic", String.valueOf(topic.getId()),
                "Vypísaná a schválená téma záverečnej práce: " + topic.getTitleSk(), null);

        return ThesisTopicDto.from(topic);
    }

    @Transactional
    public ThesisDto applyAndAssignTopic(Long topicId, Long studentId) {
        ThesisTopic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new ThesisDomainException("Téma záverečnej práce neexistuje."));
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));

        if (thesisRepository.existsByTopic_Id(topicId)) {
            throw new ThesisDomainException("Táto téma záverečnej práce je už pridelená inému študentovi.");
        }
        if (thesisRepository.findFirstByStudent_IdOrderByUpdatedAtDesc(studentId).isPresent()) {
            throw new ThesisDomainException("Študent už má pridelenú tému záverečnej práce.");
        }

        topic.setStatus("PRIDELENA");
        topicRepository.save(topic);

        Thesis thesis = new Thesis(topic, student, topic.getSupervisor(), "V_RIESENI");
        thesis.setDefenseDate(LocalDateTime.of(2027, 5, 28, 9, 30));
        thesis.setDefenseRoom("B32 (Komisia KPI-01)");
        Thesis saved = thesisRepository.save(thesis);

        notificationRepository.save(new Notification(student,
                "Téma záverečnej práce „" + topic.getTitleSk() + "“ vám bola pridelená. Zadanie je vygenerované."));
        auditLogService.record(student.getPersonalNumber(), "STUDENT",
                "ASSIGN_THESIS_TOPIC", "Thesis", String.valueOf(saved.getId()),
                "Pridelená téma záverečnej práce „" + topic.getTitleSk() + "“ študentovi " + student.getPersonalNumber(), null);

        return ThesisDto.from(saved);
    }

    @Transactional
    public ThesisDto submitThesisWork(Long thesisId, SubmitThesisRequest request) {
        Thesis thesis = thesisRepository.findById(thesisId)
                .orElseThrow(() -> new ThesisDomainException("Záverečná práca s id=" + thesisId + " neexistuje."));

        thesis.setFileName(request.fileName());
        thesis.setAbstractSk(request.abstractSk());
        thesis.setKeywords(request.keywords());
        thesis.setSubmittedAt(Instant.now());

        // Simulácia CRZP integrácie a antiplagiátorského protokolu (UC-3.3)
        String crzpId = "CRZP-TUKE-2027-" + (10000 + thesis.getId());
        BigDecimal score = BigDecimal.valueOf(4.2 + (thesis.getId() % 9) * 1.1)
                .setScale(2, RoundingMode.HALF_UP);
        thesis.setCrzpExternalId(crzpId);
        thesis.setPlagiarismScore(score);
        thesis.setStatus(thesis.getSupervisorReview() != null && thesis.getOpponentReview() != null
                ? "PRIPRAVENA_NA_OBHAJOBU"
                : "V_KONTROLE_CRZP");
        thesis.setUpdatedAt(Instant.now());

        Thesis saved = thesisRepository.save(thesis);
        notificationRepository.save(new Notification(thesis.getStudent(),
                "Záverečná práca bola odovzdaná a zaregistrovaná v CRZP (" + crzpId + "), zhoda: " + score + " %."));
        auditLogService.record(thesis.getStudent().getPersonalNumber(), "STUDENT",
                "SUBMIT_THESIS_CRZP", "Thesis", String.valueOf(saved.getId()),
                "Odovzdaná práca " + request.fileName() + ", CRZP ID: " + crzpId + ", zhoda: " + score + "%", null);

        return ThesisDto.from(saved);
    }

    @Transactional
    public ThesisDto submitReview(Long thesisId, SubmitReviewRequest request) {
        Thesis thesis = thesisRepository.findById(thesisId)
                .orElseThrow(() -> new ThesisDomainException("Záverečná práca s id=" + thesisId + " neexistuje."));

        if ("SUPERVISOR".equalsIgnoreCase(request.reviewerRole())) {
            thesis.setSupervisorReview(request.reviewText());
            thesis.setSupervisorGrade(request.proposedGrade());
        } else {
            thesis.setOpponentReview(request.reviewText());
            thesis.setOpponentGrade(request.proposedGrade());
            if (request.opponentName() != null && !request.opponentName().isBlank()) {
                thesis.setOpponentName(request.opponentName());
            }
        }

        if (thesis.getSupervisorReview() != null && thesis.getOpponentReview() != null
                && thesis.getFileName() != null) {
            thesis.setStatus("PRIPRAVENA_NA_OBHAJOBU");
        }
        thesis.setUpdatedAt(Instant.now());

        Thesis saved = thesisRepository.save(thesis);
        notificationRepository.save(new Notification(thesis.getStudent(),
                "K vašej záverečnej práci bol vložený nový posudok (" + request.reviewerRole() + ", návrh: " + request.proposedGrade() + ")."));
        auditLogService.record("TEACHER", "TEACHER",
                "SUBMIT_THESIS_REVIEW", "Thesis", String.valueOf(saved.getId()),
                "Vložený posudok (" + request.reviewerRole() + ") s návrhom známky " + request.proposedGrade(), null);

        return ThesisDto.from(saved);
    }

    @Transactional
    public ThesisDto evaluateDefense(Long thesisId, DefenseEvaluationRequest request) {
        Thesis thesis = thesisRepository.findById(thesisId)
                .orElseThrow(() -> new ThesisDomainException("Záverečná práca s id=" + thesisId + " neexistuje."));

        thesis.setFinalGrade(request.finalGrade());
        thesis.setStatus("FX".equalsIgnoreCase(request.finalGrade()) ? "NEOBHAJENA" : "OBHAJENA");
        if (request.defenseRoom() != null && !request.defenseRoom().isBlank()) {
            thesis.setDefenseRoom(request.defenseRoom());
        }
        thesis.setUpdatedAt(Instant.now());

        Thesis saved = thesisRepository.save(thesis);
        notificationRepository.save(new Notification(thesis.getStudent(),
                "Výsledok obhajoby záverečnej práce: " + saved.getStatus() + " (známka " + saved.getFinalGrade() + ")."));
        auditLogService.record("COMMISSION", "TEACHER",
                "DEFENSE_EVALUATION", "Thesis", String.valueOf(saved.getId()),
                "Uzavretá obhajoba práce so známkou " + saved.getFinalGrade() + " (" + saved.getStatus() + ")", null);

        return ThesisDto.from(saved);
    }

    public record ThesisTopicDto(
            Long id,
            String titleSk,
            String titleEn,
            String description,
            String thesisType,
            String programCode,
            String departmentCode,
            Long supervisorId,
            String supervisorName,
            String academicYear,
            String status) {

        public static ThesisTopicDto from(ThesisTopic t) {
            String supName = (t.getSupervisor().getTitles() != null ? t.getSupervisor().getTitles() + " " : "")
                    + t.getSupervisor().getFirstName() + " " + t.getSupervisor().getLastName();
            return new ThesisTopicDto(
                    t.getId(), t.getTitleSk(), t.getTitleEn(), t.getDescription(),
                    t.getThesisType(), t.getProgramCode(), t.getDepartmentCode(),
                    t.getSupervisor().getId(), supName, t.getAcademicYear(), t.getStatus()
            );
        }
    }

    public record ThesisDto(
            Long id,
            Long topicId,
            String titleSk,
            String titleEn,
            String thesisType,
            String departmentCode,
            Long studentId,
            String studentName,
            String studentPersonalNumber,
            String supervisorName,
            String opponentName,
            String status,
            String abstractSk,
            String keywords,
            String fileName,
            String crzpExternalId,
            BigDecimal plagiarismScore,
            String supervisorReview,
            String supervisorGrade,
            String opponentReview,
            String opponentGrade,
            LocalDateTime defenseDate,
            String defenseRoom,
            String finalGrade,
            Instant submittedAt) {

        public static ThesisDto from(Thesis th) {
            ThesisTopic topic = th.getTopic();
            String supName = (th.getSupervisor().getTitles() != null ? th.getSupervisor().getTitles() + " " : "")
                    + th.getSupervisor().getFirstName() + " " + th.getSupervisor().getLastName();
            return new ThesisDto(
                    th.getId(),
                    topic.getId(),
                    topic.getTitleSk(),
                    topic.getTitleEn(),
                    topic.getThesisType(),
                    topic.getDepartmentCode(),
                    th.getStudent().getId(),
                    th.getStudent().getFirstName() + " " + th.getStudent().getLastName(),
                    th.getStudent().getPersonalNumber(),
                    supName,
                    th.getOpponentName(),
                    th.getStatus(),
                    th.getAbstractSk(),
                    th.getKeywords(),
                    th.getFileName(),
                    th.getCrzpExternalId(),
                    th.getPlagiarismScore(),
                    th.getSupervisorReview(),
                    th.getSupervisorGrade(),
                    th.getOpponentReview(),
                    th.getOpponentGrade(),
                    th.getDefenseDate(),
                    th.getDefenseRoom(),
                    th.getFinalGrade(),
                    th.getSubmittedAt()
            );
        }
    }

    public record CreateTopicRequest(
            String titleSk,
            String titleEn,
            String description,
            String thesisType,
            String programCode,
            String departmentCode,
            Long supervisorId) {}

    public record SubmitThesisRequest(
            String fileName,
            String abstractSk,
            String keywords) {}

    public record SubmitReviewRequest(
            String reviewerRole, // SUPERVISOR or OPPONENT
            String opponentName,
            String reviewText,
            String proposedGrade) {}

    public record DefenseEvaluationRequest(
            String finalGrade,
            String defenseRoom) {}

    public static class ThesisDomainException extends DomainException {
        public ThesisDomainException(String detail) {
            super(HttpStatus.CONFLICT, "Operácia so záverečnou prácou nie je možná", detail);
        }
    }
}
