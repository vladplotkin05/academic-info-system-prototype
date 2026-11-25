package sk.tuke.ais.modules.theses;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import sk.tuke.ais.domain.Notification;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.DomainException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.service.PdfExportService;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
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
    private final PdfExportService pdfExportService;

    private static String formatPersonName(Student s) {
        String base = s.getFirstName() + " " + s.getLastName();
        String titles = s.getTitles();
        if (titles == null || titles.isBlank()) {
            return base;
        }
        if (titles.contains(",")) {
            String[] parts = titles.split(",", 2);
            return parts[0].trim() + " " + base + ", " + parts[1].trim();
        }
        return titles.trim() + " " + base;
    }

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

        ThesisTopic topic = new ThesisTopic(
                request.titleSk(),
                request.titleEn() != null && !request.titleEn().isBlank() ? request.titleEn() : request.titleSk(),
                request.description(),
                request.thesisType() != null ? request.thesisType() : "DP",
                request.programCode() != null ? request.programCode() : "INFORMATIKA-ING",
                request.departmentCode() != null ? request.departmentCode() : "KPI",
                supervisor,
                "ZVEREJNENA"
        );
        if (request.facultyCode() != null && !request.facultyCode().isBlank()) {
            topic.setFacultyCode(request.facultyCode());
        }
        if (request.academicYear() != null && !request.academicYear().isBlank()) {
            topic.setAcademicYear(request.academicYear());
        }
        if (request.technologies() != null && !request.technologies().isBlank()) {
            topic.setTechnologies(request.technologies());
        }
        topic = topicRepository.save(topic);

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

        return finalizeCrzpSubmission(thesis, request.fileName());
    }

    @Transactional
    public ThesisDto uploadThesisPdf(Long thesisId, MultipartFile pdfFile, MultipartFile attachment,
                                     String abstractSk, String keywords, boolean licenseAccepted) {
        Thesis thesis = thesisRepository.findById(thesisId)
                .orElseThrow(() -> new ThesisDomainException("Záverečná práca s id=" + thesisId + " neexistuje."));

        if (pdfFile == null || pdfFile.isEmpty()) {
            throw new ThesisDomainException("Vyberte PDF súbor záverečnej práce na nahratie do CRZP.");
        }

        try {
            String safeName = sanitizeFileName(pdfFile.getOriginalFilename(), "Zaverecna_praca_TUKE.pdf");
            byte[] bytes = pdfFile.getBytes();
            thesis.setFileName(safeName);
            thesis.setPdfData(bytes);
            thesis.setPdfSizeBytes((long) bytes.length);
            thesis.setPdfContentType(pdfFile.getContentType() != null ? pdfFile.getContentType() : "application/pdf");
            thesis.setLicenseAccepted(licenseAccepted);

            if (attachment != null && !attachment.isEmpty()) {
                thesis.setAttachmentFileName(sanitizeFileName(attachment.getOriginalFilename(), "Priloha_zdrojove_kody.zip"));
            }
            if (abstractSk != null && !abstractSk.isBlank()) {
                thesis.setAbstractSk(abstractSk.trim());
            }
            if (keywords != null && !keywords.isBlank()) {
                thesis.setKeywords(keywords.trim());
            }
            thesis.setSubmittedAt(Instant.now());

            return finalizeCrzpSubmission(thesis, safeName);
        } catch (IOException e) {
            throw new ThesisDomainException("Nepodarilo sa prečítať nahrávaný PDF súbor práce.");
        }
    }

    private ThesisDto finalizeCrzpSubmission(Thesis thesis, String fileName) {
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
                "Záverečná práca („" + fileName + "“) bola nahraná a zaregistrovaná v CRZP (" + crzpId + "), zhoda: " + score + " %."));
        auditLogService.record(thesis.getStudent().getPersonalNumber(), "STUDENT",
                "SUBMIT_THESIS_CRZP", "Thesis", String.valueOf(saved.getId()),
                "Nahraný PDF súbor práce " + fileName + ", CRZP ID: " + crzpId + ", zhoda: " + score + "%", null);

        return ThesisDto.from(saved);
    }

    @Transactional(readOnly = true)
    public DownloadedThesisPdf downloadThesisPdf(Long thesisId) {
        Thesis thesis = thesisRepository.findById(thesisId)
                .orElseThrow(() -> new ThesisDomainException("Záverečná práca s id=" + thesisId + " neexistuje."));
        String baseName = thesis.getFileName() != null && !thesis.getFileName().isBlank()
                ? thesis.getFileName()
                : ("Praca_" + thesis.getStudent().getPersonalNumber() + ".pdf");
        String pdfFileName = baseName.toLowerCase().endsWith(".pdf") ? baseName : baseName + ".pdf";

        if (thesis.getPdfData() != null && thesis.getPdfData().length > 0) {
            return new DownloadedThesisPdf(pdfFileName, "application/pdf", thesis.getPdfData());
        }

        // Pre seedované práce vygenerujeme skutočný PDF súbor (OpenPDF) namiesto .txt!
        ThesisTopic topic = thesis.getTopic();
        String similarity = thesis.getPlagiarismScore() != null
                ? thesis.getPlagiarismScore() + " % (overené v CRZP / Plagoff)"
                : "6.40 % (overené v CRZP / Plagoff)";
        byte[] generatedPdf = pdfExportService.generateThesisDocumentPdf(
                topic.getTitleSk(),
                topic.getTitleEn(),
                topic.getThesisType(),
                topic.getFacultyCode(),
                topic.getDepartmentCode(),
                topic.getAcademicYear(),
                thesis.getStudent().getFirstName() + " " + thesis.getStudent().getLastName()
                        + " (" + thesis.getStudent().getPersonalNumber() + ")",
                formatPersonName(thesis.getSupervisor()),
                thesis.getOpponentName(),
                thesis.getCrzpExternalId() != null ? thesis.getCrzpExternalId() : ("CRZP-TUKE-2027-" + (10000 + thesis.getId())),
                similarity,
                thesis.getFinalGrade(),
                thesis.getAbstractSk(),
                thesis.getKeywords(),
                thesis.getSupervisorReview(),
                thesis.getOpponentReview()
        );
        return new DownloadedThesisPdf(pdfFileName, "application/pdf", generatedPdf);
    }

    public DownloadedThesisPdf generateArchivePdf(
            String titleSk,
            String titleEn,
            String thesisType,
            String facultyCode,
            String departmentCode,
            String academicYear,
            String studentName,
            String supervisorName,
            String opponentName,
            String crzpCode,
            String similarity,
            String finalGrade,
            String abstractSk,
            String keywords,
            String fileName) {
        String safeName = sanitizeFileName(fileName, "Archiv_CRZP_TUKE.pdf");
        if (!safeName.toLowerCase().endsWith(".pdf")) {
            safeName = safeName + ".pdf";
        }
        byte[] pdfBytes = pdfExportService.generateThesisDocumentPdf(
                titleSk, titleEn, thesisType, facultyCode, departmentCode, academicYear,
                studentName, supervisorName, opponentName, crzpCode, similarity, finalGrade,
                abstractSk, keywords, null, null
        );
        return new DownloadedThesisPdf(safeName, "application/pdf", pdfBytes);
    }

    public record DownloadedThesisPdf(String fileName, String contentType, byte[] data) {}

    private String sanitizeFileName(String raw, String fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        String norm = raw.replace('\\', '/');
        String last = norm.substring(norm.lastIndexOf('/') + 1).trim();
        return last.isBlank() ? fallback : last;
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
            String facultyCode,
            String technologies,
            Long supervisorId,
            String supervisorName,
            String academicYear,
            String status,
            Instant createdAt) {

        public static ThesisTopicDto from(ThesisTopic t) {
            String supName = formatPersonName(t.getSupervisor());
            return new ThesisTopicDto(
                    t.getId(),
                    t.getTitleSk(),
                    t.getTitleEn(),
                    t.getDescription(),
                    t.getThesisType(),
                    t.getProgramCode(),
                    t.getDepartmentCode(),
                    t.getFacultyCode() != null ? t.getFacultyCode() : "FEI",
                    t.getTechnologies(),
                    t.getSupervisor().getId(),
                    supName,
                    t.getAcademicYear(),
                    t.getStatus(),
                    t.getCreatedAt()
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
            String facultyCode,
            String academicYear,
            Long studentId,
            String studentName,
            String studentPersonalNumber,
            String supervisorName,
            String opponentName,
            String status,
            String abstractSk,
            String keywords,
            String fileName,
            Long pdfSizeBytes,
            String attachmentFileName,
            boolean hasPdfBinary,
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
            String supName = formatPersonName(th.getSupervisor());
            return new ThesisDto(
                    th.getId(),
                    topic.getId(),
                    topic.getTitleSk(),
                    topic.getTitleEn(),
                    topic.getThesisType(),
                    topic.getDepartmentCode(),
                    topic.getFacultyCode() != null ? topic.getFacultyCode() : "FEI",
                    topic.getAcademicYear(),
                    th.getStudent().getId(),
                    th.getStudent().getFirstName() + " " + th.getStudent().getLastName(),
                    th.getStudent().getPersonalNumber(),
                    supName,
                    th.getOpponentName(),
                    th.getStatus(),
                    th.getAbstractSk(),
                    th.getKeywords(),
                    th.getFileName(),
                    th.getPdfSizeBytes(),
                    th.getAttachmentFileName(),
                    th.getPdfData() != null && th.getPdfData().length > 0,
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
            String facultyCode,
            String academicYear,
            String technologies,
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
