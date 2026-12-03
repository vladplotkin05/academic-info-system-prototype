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

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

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

        int points = 200 + Math.min(250, request.distanceKm());
        BigDecimal price = request.dormitoryName().contains("Jedlíkova 9")
                ? new BigDecimal("96.00")
                : new BigDecimal("88.50");

        DormitoryApplication application = dormitoryRepository
                .findFirstByStudent_IdAndAcademicYearAndStatusInOrderByCreatedAtDesc(
                        student.getId(), "2026/2027", List.of("PODANA", "SPRACOVANA"))
                .orElseGet(() -> new DormitoryApplication(student, "2026/2027", request.dormitoryName(),
                        request.roomType(), request.distanceKm(), points, price, "PODANA", request.assignedRoom()));
        application.setDormitoryName(request.dormitoryName());
        application.setRoomType(request.roomType());
        application.setDistanceKm(request.distanceKm());
        application.setPointsCalculated(points);
        application.setMonthlyPriceEur(price);
        application.setAssignedRoom(request.assignedRoom());
        DormitoryApplication saved = dormitoryRepository.save(application);

        auditLogService.record(student.getPersonalNumber(), "STUDENT", "APPLY_DORMITORY",
                "DormitoryApplication", String.valueOf(saved.getId()),
                "Podaná žiadosť o ubytovanie v ŠD " + request.dormitoryName() + " (bodov: " + points + ")", null);

        return DormitoryDto.from(saved);
    }

    @Transactional
    public void updateContactProfile(Long studentId, String phone, String email, String iban) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        student.setPhone(phone);
        student.setEmail(email);
        student.setIban(iban.replaceAll("\\s", "").toUpperCase());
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
        if ("PRIDELENE".equalsIgnoreCase(status) && assignedRoom != null && !assignedRoom.isBlank()) {
            long occupied = dormitoryRepository.countByAssignedRoomIgnoreCaseAndStatusInAndIdNot(
                    assignedRoom.trim(), List.of("PRIDELENE", "UBYTOVANY"), id);
            if (occupied >= 2) {
                throw new PortalException("Izba " + assignedRoom + " je plná (kapacita 2 osoby). Vyberte inú izbu.");
            }
        }
        app.setStatus(status);
        if (assignedRoom != null && !assignedRoom.isBlank()) {
            app.setAssignedRoom(assignedRoom);
        }
        DormitoryApplication saved = dormitoryRepository.save(app);

        notificationRepository.save(new Notification(app.getStudent(),
                "Stav vašej žiadosti o ubytovanie (" + app.getDormitoryName() + ") bol zmenený na: " + status
                        + (assignedRoom != null && !assignedRoom.isBlank() ? ", izba: " + assignedRoom : "")));
        auditLogService.record("REGISTRAR", "REGISTRAR", "DECIDE_DORMITORY",
                "DormitoryApplication", String.valueOf(id),
                "Zmenený stav ubytovania pre " + app.getStudent().getPersonalNumber() + " na " + status, assignedRoom);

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
            Instant createdAt) {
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
                    a.getCreatedAt()
            );
        }
    }

    public record CreateDormitoryRequest(
            Long studentId,
            String dormitoryName,
            String roomType,
            int distanceKm,
            String assignedRoom) {}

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
