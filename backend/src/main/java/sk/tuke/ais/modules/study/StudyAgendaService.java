package sk.tuke.ais.modules.study;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.Notification;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.DomainException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.EnumSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StudyAgendaService {

    private static final String DEFAULT_ACADEMIC_YEAR = "2026/2027";

    private final EnrollmentSheetRepository enrollmentSheetRepository;
    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final GradeRepository gradeRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogService auditLogService;

    @Transactional
    public EnrollmentSheetResponse getOrCreateSheet(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        EnrollmentSheet sheet = enrollmentSheetRepository
                .findByStudent_IdAndAcademicYear(studentId, DEFAULT_ACADEMIC_YEAR)
                .orElseGet(() -> enrollmentSheetRepository.save(
                        new EnrollmentSheet(student, DEFAULT_ACADEMIC_YEAR,
                                student.getStudyYear() != null ? student.getStudyYear() : 2)));
        return toResponse(sheet);
    }

    @Transactional
    public List<EnrollmentSheetResponse> getAllSheets() {
        for (Student student : studentRepository.findAll()) {
            if (student.getRole().name().equals("STUDENT")) {
                enrollmentSheetRepository.findByStudent_IdAndAcademicYear(student.getId(), DEFAULT_ACADEMIC_YEAR)
                        .orElseGet(() -> enrollmentSheetRepository.save(
                                new EnrollmentSheet(student, DEFAULT_ACADEMIC_YEAR,
                                        student.getStudyYear() != null ? student.getStudyYear() : 2)));
            }
        }
        return enrollmentSheetRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public EnrollmentSheetResponse submitSheet(Long studentId) {
        EnrollmentSheet sheet = enrollmentSheetRepository
                .findByStudent_IdAndAcademicYear(studentId, DEFAULT_ACADEMIC_YEAR)
                .orElseGet(() -> {
                    Student student = studentRepository.findById(studentId)
                            .orElseThrow(() -> new StudentNotFoundException(studentId));
                    return enrollmentSheetRepository.save(new EnrollmentSheet(student, DEFAULT_ACADEMIC_YEAR, 2));
                });

        if ("SCHVALENY".equals(sheet.getStatus())) {
            throw new SheetStateException("Zápisový list je už schválený a uzamknutý.");
        }

        sheet.submit();
        enrollmentSheetRepository.save(sheet);

        auditLogService.record(
                sheet.getStudent().getPersonalNumber(),
                "STUDENT",
                "SUBMIT_ENROLLMENT_SHEET",
                "EnrollmentSheet",
                String.valueOf(sheet.getId()),
                "Študent odoslal zápisový list na schválenie pre akad. rok " + sheet.getAcademicYear(),
                null);

        return toResponse(sheet);
    }

    @Transactional
    public EnrollmentSheetResponse decideSheet(Long sheetId, String action, String comment, String actorName) {
        EnrollmentSheet sheet = enrollmentSheetRepository.findById(sheetId)
                .orElseThrow(() -> new SheetStateException("Zápisový list s id=" + sheetId + " neexistuje."));

        String signer = actorName == null || actorName.isBlank() ? "Študijné oddelenie FEI" : actorName;
        switch (action.toUpperCase()) {
            case "APPROVE" -> {
                sheet.approve(signer, comment);
                notificationRepository.save(new Notification(sheet.getStudent(),
                        "Váš zápisový list na rok " + sheet.getAcademicYear() + " bol schválený a uzamknutý (" + signer + ")."));
                auditLogService.record(signer, "REGISTRAR", "APPROVE_ENROLLMENT_SHEET", "EnrollmentSheet",
                        String.valueOf(sheet.getId()),
                        "Zápisový list študenta " + sheet.getStudent().getPersonalNumber() + " bol schválený.",
                        comment);
            }
            case "RETURN" -> {
                sheet.returnToStudent(comment == null || comment.isBlank() ? "Prosím upravte výber predmetov." : comment);
                notificationRepository.save(new Notification(sheet.getStudent(),
                        "Zápisový list bol vrátený na prepracovanie: " + sheet.getRegistrarComment()));
                auditLogService.record(signer, "REGISTRAR", "RETURN_ENROLLMENT_SHEET", "EnrollmentSheet",
                        String.valueOf(sheet.getId()),
                        "Zápisový list študenta " + sheet.getStudent().getPersonalNumber() + " vrátený na prepracovanie.",
                        comment);
            }
            case "REOPEN" -> {
                sheet.reopenByRegistrar(comment == null || comment.isBlank() ? "Odomknuté referentom pre úpravu." : comment);
                notificationRepository.save(new Notification(sheet.getStudent(),
                        "Váš zápisový list bol dočasne odomknutý študijným referentom."));
                auditLogService.record(signer, "REGISTRAR", "REOPEN_ENROLLMENT_SHEET", "EnrollmentSheet",
                        String.valueOf(sheet.getId()),
                        "Zápisový list študenta " + sheet.getStudent().getPersonalNumber() + " odomknutý referentom (A10).",
                        comment);
            }
            default -> throw new SheetStateException("Neznáma akcia nad zápisovým listom: " + action);
        }

        return toResponse(enrollmentSheetRepository.save(sheet));
    }

    /**
     * Výpočet VŠP podľa vzorca z requirements.md (UC-2.4):
     * VŠP = sum(k_i * z_i) / sum(k_i), kde A=1.0, B=1.5, C=2.0, D=2.5, E=3.0, FX=4.0.
     */
    public double calculateWeightedStudyAverage(List<Grade> grades) {
        if (grades.isEmpty()) return 0.0;
        double weightedSum = 0.0;
        int totalCredits = 0;
        for (Grade g : grades) {
            int credits = g.getCourse().getCredits();
            double numeric = numericGrade(g.getGradeValue());
            weightedSum += credits * numeric;
            totalCredits += credits;
        }
        if (totalCredits == 0) return 0.0;
        return Math.round((weightedSum / totalCredits) * 100.0) / 100.0;
    }

    private double numericGrade(String code) {
        return switch (code) {
            case "A" -> 1.0;
            case "B" -> 1.5;
            case "C" -> 2.0;
            case "D" -> 2.5;
            case "E" -> 3.0;
            default -> 4.0; // FX
        };
    }

    private EnrollmentSheetResponse toResponse(EnrollmentSheet sheet) {
        Student student = sheet.getStudent();
        List<Enrollment> activeEnrollments = enrollmentRepository
                .findAllByStudentIdAndStatusOrderByCourse_CodeAsc(student.getId(), EnrollmentStatus.ENROLLED);
        List<Grade> grades = gradeRepository
                .findAllByStudent_IdOrderByAcademicYearDescCourse_CodeAsc(student.getId());

        int plannedCredits = activeEnrollments.stream()
                .mapToInt(e -> e.getCourse().getCredits())
                .sum();
        int earnedCredits = grades.stream()
                .filter(g -> !"FX".equals(g.getGradeValue()))
                .mapToInt(g -> g.getCourse().getCredits())
                .sum();
        double vsp = calculateWeightedStudyAverage(grades);

        List<EnrollmentSheetResponse.RegisteredCourseItem> items = activeEnrollments.stream()
                .map(e -> new EnrollmentSheetResponse.RegisteredCourseItem(
                        e.getCourse().getId(),
                        e.getCourse().getCode(),
                        e.getCourse().getName(),
                        e.getCourse().getType(),
                        e.getCourse().getSemester(),
                        e.getCourse().getCredits(),
                        "SCHVALENY".equals(sheet.getStatus()) ? "POTVRDENY" : "ZAPISANY"
                ))
                .toList();

        return new EnrollmentSheetResponse(
                sheet.getId(),
                student.getId(),
                student.getFirstName() + " " + student.getLastName(),
                student.getPersonalNumber(),
                student.getStudyProgramCode() != null ? student.getStudyProgramCode() : "INFORMATIKA-BC",
                student.getFacultyCode() != null ? student.getFacultyCode() : "FEI",
                sheet.getAcademicYear(),
                sheet.getStudyYear(),
                sheet.getStatus(),
                plannedCredits,
                earnedCredits,
                vsp,
                sheet.getRegistrarComment(),
                sheet.getSignedBy(),
                sheet.getSignedAt(),
                sheet.getUpdatedAt(),
                items
        );
    }

    public static class SheetStateException extends DomainException {
        public SheetStateException(String detail) {
            super(HttpStatus.CONFLICT, "Operácia nad zápisovým listom nie je povolená", detail);
        }
    }
}
