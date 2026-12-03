package sk.tuke.ais.modules.portal;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Notification;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.DomainException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.modules.study.StudyAgendaService;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.math.RoundingMode;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class MaisPortalService {

    private final DormitoryApplicationRepository dormitoryRepository;
    private final CourseSurveyRepository surveyRepository;
    private final FinanceRecordRepository financeRepository;
    private final AnnouncementRepository announcementRepository;
    private final StudentRequestRepository studentRequestRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogService auditLogService;
    private final GradeRepository gradeRepository;
    private final StudyAgendaService studyAgendaService;

    /** Kapacita jednej izby (bunka 2+2 → izba pre 2 osoby). */
    public static final int ROOM_CAPACITY = 2;
    private static final List<String> OCCUPYING_STATUSES = List.of("PRIDELENE", "UBYTOVANY");
    private static final Pattern ROOM_PATTERN = Pattern.compile("(?i)(?:blok\\s*)?([A-D])\\s*(?:[/·.,\\-]|\\s)*\\s*(?:izba\\s*(?:č\\.)?\\s*)?(\\d{3,4})");

    // --- 1. Ubytovanie (Dormitories) ---

    @Transactional(readOnly = true)
    public List<DormitoryDto> getDormitoryApplications(Long studentId) {
        List<DormitoryApplication> list = studentId == null
                ? dormitoryRepository.findAllByOrderByPointsCalculatedDesc()
                : dormitoryRepository.findAllByStudent_IdOrderByCreatedAtDesc(studentId);
        return list.stream().map(DormitoryDto::from).toList();
    }

    @Transactional
    public DormitoryDto submitDormitoryApplication(CreateDormitoryRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new StudentNotFoundException(request.studentId()));

        double vsp = studyAgendaService.calculateWeightedStudyAverage(
                gradeRepository.findAllByStudent_IdOrderByAcademicYearDescCourse_CodeAsc(student.getId()));
        int points = calculateDormitoryPoints(vsp, request.distanceKm(), request.bonusPoints());
        String room = normalizeRoom(request.assignedRoom());
        if (room != null && countRoomOccupants(room, null, student.getId()) >= ROOM_CAPACITY) {
            throw new PortalException("Izba " + room + " je už plná (kapacita " + ROOM_CAPACITY + " osoby). Vyberte inú izbu.");
        }
        BigDecimal price = request.dormitoryName().contains("Jedlíkova 9")
                ? new BigDecimal("96.00")
                : new BigDecimal("88.50");

        DormitoryApplication application = dormitoryRepository
                .findFirstByStudent_IdAndAcademicYearAndStatusInOrderByCreatedAtDesc(
                        student.getId(), "2026/2027", List.of("PODANA", "SPRACOVANA"))
                .orElseGet(() -> new DormitoryApplication(student, "2026/2027", request.dormitoryName(),
                        request.roomType(), request.distanceKm(), points, price, "PODANA", room));
        application.setDormitoryName(request.dormitoryName());
        application.setRoomType(request.roomType());
        application.setDistanceKm(request.distanceKm());
        application.setPointsCalculated(points);
        application.setMonthlyPriceEur(price);
        application.setAssignedRoom(room);
        DormitoryApplication saved = dormitoryRepository.save(application);

        auditLogService.record(student.getPersonalNumber(), "STUDENT", "APPLY_DORMITORY",
                "DormitoryApplication", String.valueOf(saved.getId()),
                "Podaná žiadosť o ubytovanie v ŠD " + request.dormitoryName() + " (VŠP " + vsp + ", bodov: " + points + ")", null);

        return DormitoryDto.from(saved);
    }

    @Transactional
    public void updateContactProfile(Long studentId, String phone, String email, String iban) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        String normalizedIban = iban == null ? "" : iban.replaceAll("\\s", "").toUpperCase();
        String normalizedPhone = phone == null ? "" : phone.trim().replaceAll("\\s{2,}", " ");
        // Obrana aj mimo controllera (napr. volanie zo služieb/testov)
        if (!normalizedPhone.matches(MaisPortalController.PHONE_REGEX)) {
            throw new IllegalArgumentException("Telefónne číslo musí byť v medzinárodnom formáte, napr. +421 905 123 456.");
        }
        if (!normalizedIban.matches(MaisPortalController.IBAN_REGEX)) {
            throw new IllegalArgumentException("IBAN nemá platný formát.");
        }
        student.setPhone(normalizedPhone);
        student.setEmail(email);
        student.setIban(normalizedIban);
    }

    @Transactional(readOnly = true)
    public ContactProfileDto getContactProfile(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        return new ContactProfileDto(student.getPhone(), student.getEmail(), student.getIban());
    }

    @Transactional
    public DormitoryDto decideDormitory(Long id, String status, String assignedRoom) {
        DormitoryApplication app = dormitoryRepository.findById(id)
                .orElseThrow(() -> new PortalException("Žiadosť o ubytovanie neexistuje."));
        if (assignedRoom == null || assignedRoom.isBlank()) {
            assignedRoom = app.getAssignedRoom();
        } else {
            assignedRoom = normalizeRoom(assignedRoom);
        }
        if (status != null && OCCUPYING_STATUSES.contains(status.toUpperCase()) && assignedRoom != null) {
            long occupied = countRoomOccupants(assignedRoom, id, app.getStudent().getId());
            if (occupied >= ROOM_CAPACITY) {
                throw new PortalException("Izba " + assignedRoom + " je plná (kapacita " + ROOM_CAPACITY
                        + " osoby). Žiadosť nie je možné potvrdiť, vyberte inú izbu.");
            }
        }
        app.setStatus(status);
        if (assignedRoom != null && !assignedRoom.isBlank()) {
            app.setAssignedRoom(assignedRoom);
        }
        DormitoryApplication saved = dormitoryRepository.save(app);
        if (status != null && OCCUPYING_STATUSES.contains(status.toUpperCase())) {
            // pri pridelení novej izby sa predchádzajúce ubytovanie toho istého študenta ukončí (žiadne duplicity v registri)
            dormitoryRepository.findAllByStudent_IdOrderByCreatedAtDesc(app.getStudent().getId()).stream()
                    .filter(other -> !other.getId().equals(saved.getId()) && OCCUPYING_STATUSES.contains(other.getStatus()))
                    .forEach(other -> {
                        other.setStatus("UKONCENE");
                        dormitoryRepository.save(other);
                    });
        }

        notificationRepository.save(new Notification(app.getStudent(),
                "Stav vašej žiadosti o ubytovanie (" + app.getDormitoryName() + ") bol zmenený na: " + status
                        + (assignedRoom != null && !assignedRoom.isBlank() ? ", izba: " + assignedRoom : "")));
        auditLogService.record("UBYTOVACKA", "UBYTOVACKA", "DECIDE_DORMITORY",
                "DormitoryApplication", String.valueOf(id),
                "Zmenený stav ubytovania pre " + app.getStudent().getPersonalNumber() + " na " + status, assignedRoom);

        return DormitoryDto.from(saved);
    }

    /** Obsadenosť izieb (normalizovaná izba → počet pridelených/ubytovaných). Bez osobných údajov. */
    @Transactional(readOnly = true)
    public Map<String, Long> getRoomOccupancy() {
        Map<String, Long> result = new TreeMap<>();
        for (DormitoryApplication a : dormitoryRepository.findAll()) {
            String room = normalizeRoom(a.getAssignedRoom());
            if (room != null && OCCUPYING_STATUSES.contains(a.getStatus())) {
                result.merge(room, 1L, Long::sum);
            }
        }
        return result;
    }

    private long countRoomOccupants(String normalizedRoom, Long excludeApplicationId, Long excludeStudentId) {
        return dormitoryRepository.findAll().stream()
                .filter(a -> OCCUPYING_STATUSES.contains(a.getStatus()))
                .filter(a -> excludeApplicationId == null || !excludeApplicationId.equals(a.getId()))
                .filter(a -> excludeStudentId == null || !excludeStudentId.equals(a.getStudent().getId()))
                .filter(a -> normalizedRoom.equals(normalizeRoom(a.getAssignedRoom())))
                .count();
    }

    /** "Blok B · Izba 412", "B/412", "b 412" → "B/412". */
    public static String normalizeRoom(String raw) {
        if (raw == null || raw.isBlank()) return null;
        Matcher m = ROOM_PATTERN.matcher(raw);
        if (m.find()) return m.group(1).toUpperCase() + "/" + m.group(2);
        return raw.trim().toUpperCase();
    }

    /**
     * Body za ubytovanie: prospech (VŠP 1,0 → 100 b., 4,0 → 0 b.; bez známok 0 b.)
     * + vzdialenosť (1 b. za 2 km, max. 100 b.) + ostatné kritériá dotazníka (orezané na -180 až +255 b.).
     */
    public static int calculateDormitoryPoints(double vsp, int distanceKm, Integer bonusPoints) {
        int prospech = vsp <= 0 ? 0 : (int) Math.round(Math.max(0, Math.min(100, (4.0 - vsp) / 3.0 * 100.0)));
        int distance = Math.max(0, Math.min(100, Math.round(distanceKm / 2.0f)));
        int bonus = bonusPoints == null ? 0 : Math.max(-180, Math.min(255, bonusPoints));
        return prospech + distance + bonus;
    }

    public static final Set<String> ORG_ROLES = Set.of("NONE", "STUD_RADA", "STUD_POLICIA", "PC_KLUB", "BEST_IAESTE");
    public static final Set<String> DISCIPLINARY_STATUSES = Set.of("CLEAN", "PRIPOMENUTIE", "NAPOMENUTIE_DOGANA", "PODMIENECNE_VYLUCENIE");
    public static final BigDecimal MAX_SINGLE_FINE_EUR = new BigDecimal("500.00");
    private static final String DEFAULT_FINE_REASON = "Porušenie Domového poriadku ŠDaJ TUKE";

    /**
     * Ubytovačka mení evidenciu ubytovaného študenta (funkcia v ŠD, disciplinárny záznam, pokuty).
     * Všetky parametre sú voliteľné; null = bez zmeny.
     */
    @Transactional
    public DormitoryDto updateResidentRecord(Long applicationId, String orgRole, String disciplinaryStatus,
                                             BigDecimal addFineEur, boolean clearFine, String fineReason, String actor) {
        DormitoryApplication app = dormitoryRepository.findById(applicationId)
                .orElseThrow(() -> new PortalException("Žiadosť o ubytovanie neexistuje."));
        if (!OCCUPYING_STATUSES.contains(app.getStatus())) {
            throw new PortalException("Študent " + app.getStudent().getPersonalNumber()
                    + " nie je ubytovaný (stav " + app.getStatus() + "), evidenciu ŠD nie je možné meniť.");
        }
        StringBuilder changes = new StringBuilder();
        if (orgRole != null) {
            String role = orgRole.trim().toUpperCase();
            if (!ORG_ROLES.contains(role)) throw new IllegalArgumentException("Neznáma funkcia v ŠD: " + orgRole);
            app.setOrgRole(role);
            changes.append("funkcia=").append(role).append("; ");
        }
        if (disciplinaryStatus != null) {
            String status = disciplinaryStatus.trim().toUpperCase();
            if (!DISCIPLINARY_STATUSES.contains(status)) {
                throw new IllegalArgumentException("Neznámy disciplinárny záznam: " + disciplinaryStatus);
            }
            app.setDisciplinaryStatus(status);
            changes.append("disciplinárny záznam=").append(status).append("; ");
            if (!"CLEAN".equals(status)) {
                notificationRepository.save(new Notification(app.getStudent(),
                        "Ubytovacie oddelenie ŠDaJ vám udelilo disciplinárny záznam: " + status + "."));
            }
        }
        if (clearFine) {
            app.setFineEur(BigDecimal.ZERO);
            app.setFineReason(null);
            changes.append("pokuty zrušené; ");
        }
        if (addFineEur != null) {
            BigDecimal amount = addFineEur.setScale(2, RoundingMode.HALF_UP);
            if (amount.signum() <= 0 || amount.compareTo(MAX_SINGLE_FINE_EUR) > 0) {
                throw new IllegalArgumentException("Pokuta musí byť v rozsahu 0,01 – " + MAX_SINGLE_FINE_EUR + " EUR.");
            }
            String reason = fineReason == null || fineReason.isBlank() ? DEFAULT_FINE_REASON : fineReason.trim();
            app.setFineEur(app.getFineEur().add(amount));
            app.setFineReason(reason.length() > 255 ? reason.substring(0, 255) : reason);
            changes.append("pokuta +").append(amount).append(" EUR; ");
            notificationRepository.save(new Notification(app.getStudent(),
                    "Ubytovacie oddelenie ŠDaJ vám udelilo pokutu " + amount + " EUR: " + reason));
        }
        DormitoryApplication saved = dormitoryRepository.save(app);
        auditLogService.record(actor, "UBYTOVACKA", "UPDATE_DORM_RESIDENT",
                "DormitoryApplication", String.valueOf(applicationId),
                "Evidencia ŠD pre " + app.getStudent().getPersonalNumber() + ": " + changes.toString().trim(), null);
        return DormitoryDto.from(saved);
    }

    // --- 2. Študentská anketa (Surveys) ---

    @Transactional(readOnly = true)
    public List<SurveyDto> getSurveys(Long studentId) {
        List<CourseSurvey> list = studentId == null
                ? surveyRepository.findAllByOrderByCreatedAtDesc()
                : surveyRepository.findAllByStudent_IdOrderByCreatedAtDesc(studentId);
        return list.stream().map(SurveyDto::from).toList();
    }

    @Transactional
    public SurveyDto submitSurvey(CreateSurveyRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new StudentNotFoundException(request.studentId()));
        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new CourseNotFoundException(request.courseId()));

        if (surveyRepository.existsByStudent_IdAndCourse_IdAndAcademicYear(student.getId(), course.getId(), "2026/2027")) {
            throw new PortalException("Anketu pre predmet " + course.getCode() + " ste v tomto akademickom roku už vyplnili.");
        }

        CourseSurvey saved = surveyRepository.save(new CourseSurvey(
                student,
                course,
                "2026/2027",
                request.teachingQuality(),
                request.materialsQuality(),
                request.difficultyLevel(),
                request.comment(),
                request.anonymous()
        ));

        auditLogService.record(student.getPersonalNumber(), "STUDENT", "SUBMIT_COURSE_SURVEY",
                "CourseSurvey", String.valueOf(saved.getId()),
                "Odovzdané hodnotenie v študentskej ankete pre predmet " + course.getCode(), null);

        return SurveyDto.from(saved);
    }

    // --- 3. E-schránka, poplatky a štipendiá (Finance & Decisions) ---

    @Transactional(readOnly = true)
    public List<FinanceDto> getFinanceRecords(Long studentId) {
        List<FinanceRecord> list = studentId == null
                ? financeRepository.findAllByOrderByDueDateDesc()
                : financeRepository.findAllByStudent_IdOrderByDueDateDesc(studentId);
        return list.stream().map(FinanceDto::from).toList();
    }

    @Transactional
    public FinanceDto payFee(Long recordId) {
        FinanceRecord rec = financeRepository.findById(recordId)
                .orElseThrow(() -> new PortalException("Finančný predpis neexistuje."));
        rec.setStatus("UHRADENE");
        FinanceRecord saved = financeRepository.save(rec);

        notificationRepository.save(new Notification(rec.getStudent(),
                "Platba „" + rec.getTitle() + "“ (" + rec.getAmountEur() + " EUR, VS " + rec.getVariableSymbol() + ") bola spárovaná a uhradená."));
        auditLogService.record(rec.getStudent().getPersonalNumber(), "STUDENT", "PAY_FINANCE_FEE",
                "FinanceRecord", String.valueOf(saved.getId()),
                "Uhradený poplatok " + rec.getTitle() + " vo výške " + rec.getAmountEur() + " EUR", null);

        return FinanceDto.from(saved);
    }

    // --- 4. Oznamy (Announcements) ---

    @Transactional(readOnly = true)
    public List<AnnouncementDto> getAnnouncements() {
        return announcementRepository.findAllByOrderByImportantDescPublishedAtDesc().stream()
                .map(AnnouncementDto::from)
                .toList();
    }

    @Transactional
    public AnnouncementDto createAnnouncement(CreateAnnouncementRequest request) {
        Announcement saved = announcementRepository.save(new Announcement(
                request.facultyCode(),
                request.category(),
                request.title(),
                request.body(),
                request.authorName(),
                request.important()
        ));
        auditLogService.record(request.authorName(), "STAFF", "CREATE_ANNOUNCEMENT",
                "Announcement", String.valueOf(saved.getId()),
                "Publikovaný oznam: " + saved.getTitle() + " (" + saved.getFacultyCode() + ")", null);
        return AnnouncementDto.from(saved);
    }

    // --- 5. Elektronické žiadosti študentov na študijné oddelenie (Student Requests) ---

    @Transactional(readOnly = true)
    public List<StudentRequestDto> getStudentRequests(Long studentId) {
        List<StudentRequest> list = studentId == null
                ? studentRequestRepository.findAllByOrderByCreatedAtDesc()
                : studentRequestRepository.findAllByStudent_IdOrderByCreatedAtDesc(studentId);
        return list.stream().map(StudentRequestDto::from).toList();
    }

    @Transactional
    public StudentRequestDto submitStudentRequest(CreateStudentRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new StudentNotFoundException(request.studentId()));

        StudentRequest saved = studentRequestRepository.save(new StudentRequest(
                student,
                request.requestType(),
                request.subject(),
                request.reason(),
                "2026/2027"
        ));

        auditLogService.record(student.getPersonalNumber(), "STUDENT", "SUBMIT_STUDENT_REQUEST",
                "StudentRequest", String.valueOf(saved.getId()),
                "Podaná elektronická žiadosť na študijné oddelenie: " + request.requestType() + " — " + request.subject(), null);

        return StudentRequestDto.from(saved);
    }

    @Transactional
    public StudentRequestDto decideStudentRequest(Long id, String status, String comment, String decidedBy) {
        StudentRequest req = studentRequestRepository.findById(id)
                .orElseThrow(() -> new PortalException("Žiadosť študenta neexistuje."));

        req.setStatus(status);
        req.setRegistrarComment(comment);
        req.setDecidedBy(decidedBy != null && !decidedBy.isBlank() ? decidedBy : "Mgr. Mária Kováčová (Študijné odd. FEI)");
        req.setDecidedAt(Instant.now());
        String code = "ROZH-ŠO-2026/" + (400 + req.getId());
        req.setDecisionCode(code);
        StudentRequest saved = studentRequestRepository.save(req);

        // Pri schválení alebo zamietnutí doručíme úradné rozhodnutie aj do E-schránky študenta
        if ("SCHVALENA".equals(status) || "ZAMIETNUTA".equals(status)) {
            String title = ("SCHVALENA".equals(status) ? "Schválenie žiadosti: " : "Rozhodnutie o žiadosti: ") + req.getSubject();
            String desc = "Typ žiadosti: " + req.getRequestType() + ". Stanovisko študijného oddelenia: "
                    + (comment != null && !comment.isBlank() ? comment : status);
            financeRepository.save(new FinanceRecord(
                    req.getStudent(), "ROZHODNUTIE", title, desc,
                    BigDecimal.ZERO, "202600" + req.getId(), LocalDate.now(),
                    "DORUCENE", code
            ));
        }

        notificationRepository.save(new Notification(req.getStudent(),
                "Študijné oddelenie rozhodlo o vašej žiadosti „" + req.getSubject() + "“ — stav: " + status
                        + (comment != null && !comment.isBlank() ? " (" + comment + ")" : "")));

        auditLogService.record("REGISTRAR", "REGISTRAR", "DECIDE_STUDENT_REQUEST",
                "StudentRequest", String.valueOf(id),
                "Rozhodnutie o žiadosti študenta " + req.getStudent().getPersonalNumber() + ": " + status, comment);

        return StudentRequestDto.from(saved);
    }

    // --- DTOs ---

    public record DormitoryDto(
            Long id,
            Long studentId,
            String studentName,
            String personalNumber,
            String academicYear,
            String dormitoryName,
            String roomType,
            int distanceKm,
            int pointsCalculated,
            BigDecimal monthlyPriceEur,
            boolean depositPaid,
            String status,
            String assignedRoom,
            Instant createdAt,
            String orgRole,
            String disciplinaryStatus,
            BigDecimal fineEur,
            String fineReason) {
        public static DormitoryDto from(DormitoryApplication a) {
            return new DormitoryDto(
                    a.getId(),
                    a.getStudent().getId(),
                    a.getStudent().getFirstName() + " " + a.getStudent().getLastName(),
                    a.getStudent().getPersonalNumber(),
                    a.getAcademicYear(),
                    a.getDormitoryName(),
                    a.getRoomType(),
                    a.getDistanceKm(),
                    a.getPointsCalculated(),
                    a.getMonthlyPriceEur(),
                    a.isDepositPaid(),
                    a.getStatus(),
                    a.getAssignedRoom(),
                    a.getCreatedAt(),
                    a.getOrgRole(),
                    a.getDisciplinaryStatus(),
                    a.getFineEur(),
                    a.getFineReason()
            );
        }
    }

    public record CreateDormitoryRequest(
            Long studentId,
            String dormitoryName,
            String roomType,
            int distanceKm,
            String assignedRoom,
            Integer bonusPoints) {}

    public record ContactProfileDto(String phone, String email, String iban) {}

    public record SurveyDto(
            Long id,
            Long courseId,
            String courseCode,
            String courseName,
            String academicYear,
            int teachingQuality,
            int materialsQuality,
            int difficultyLevel,
            String comment,
            boolean anonymous,
            String studentLabel,
            Instant createdAt) {
        public static SurveyDto from(CourseSurvey s) {
            String label = s.isAnonymous()
                    ? "Anonymný študent (" + s.getStudent().getFacultyCode() + ")"
                    : s.getStudent().getFirstName() + " " + s.getStudent().getLastName();
            return new SurveyDto(
                    s.getId(),
                    s.getCourse().getId(),
                    s.getCourse().getCode(),
                    s.getCourse().getName(),
                    s.getAcademicYear(),
                    s.getTeachingQuality(),
                    s.getMaterialsQuality(),
                    s.getDifficultyLevel(),
                    s.getComment(),
                    s.isAnonymous(),
                    label,
                    s.getCreatedAt()
            );
        }
    }

    public record CreateSurveyRequest(
            Long studentId,
            Long courseId,
            int teachingQuality,
            int materialsQuality,
            int difficultyLevel,
            String comment,
            boolean anonymous) {}

    public record FinanceDto(
            Long id,
            Long studentId,
            String studentName,
            String personalNumber,
            String type,
            String title,
            String description,
            BigDecimal amountEur,
            String variableSymbol,
            String iban,
            LocalDate dueDate,
            String status,
            String documentCode) {
        public static FinanceDto from(FinanceRecord r) {
            return new FinanceDto(
                    r.getId(),
                    r.getStudent().getId(),
                    r.getStudent().getFirstName() + " " + r.getStudent().getLastName(),
                    r.getStudent().getPersonalNumber(),
                    r.getType(),
                    r.getTitle(),
                    r.getDescription(),
                    r.getAmountEur(),
                    r.getVariableSymbol(),
                    r.getIban(),
                    r.getDueDate(),
                    r.getStatus(),
                    r.getDocumentCode()
            );
        }
    }

    public record AnnouncementDto(
            Long id,
            String facultyCode,
            String category,
            String title,
            String body,
            String authorName,
            boolean important,
            Instant publishedAt) {
        public static AnnouncementDto from(Announcement a) {
            return new AnnouncementDto(
                    a.getId(),
                    a.getFacultyCode(),
                    a.getCategory(),
                    a.getTitle(),
                    a.getBody(),
                    a.getAuthorName(),
                    a.isImportant(),
                    a.getPublishedAt()
            );
        }
    }

    public record CreateAnnouncementRequest(
            String facultyCode,
            String category,
            String title,
            String body,
            String authorName,
            boolean important) {}

    public record StudentRequestDto(
            Long id,
            Long studentId,
            String studentName,
            String personalNumber,
            String studyProgram,
            String requestType,
            String subject,
            String reason,
            String academicYear,
            String status,
            String registrarComment,
            String decidedBy,
            String decisionCode,
            Instant createdAt,
            Instant decidedAt) {
        public static StudentRequestDto from(StudentRequest r) {
            Student s = r.getStudent();
            String prog = (s.getFacultyCode() != null ? s.getFacultyCode() : "FEI") + " • "
                    + (s.getStudyProgramCode() != null ? s.getStudyProgramCode() : "INFORMATIKA");
            return new StudentRequestDto(
                    r.getId(),
                    s.getId(),
                    s.getFirstName() + " " + s.getLastName(),
                    s.getPersonalNumber(),
                    prog,
                    r.getRequestType(),
                    r.getSubject(),
                    r.getReason(),
                    r.getAcademicYear(),
                    r.getStatus(),
                    r.getRegistrarComment(),
                    r.getDecidedBy(),
                    r.getDecisionCode(),
                    r.getCreatedAt(),
                    r.getDecidedAt()
            );
        }
    }

    public record CreateStudentRequest(
            Long studentId,
            String requestType,
            String subject,
            String reason) {}

    public static class PortalException extends DomainException {
        public PortalException(String detail) {
            super(HttpStatus.CONFLICT, "Operácia v MAIS portáli nie je možná", detail);
        }
    }
}
