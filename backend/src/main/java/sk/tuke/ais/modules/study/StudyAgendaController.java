package sk.tuke.ais.modules.study;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import sk.tuke.ais.security.AisAuthorizationService;

import java.util.List;

@RestController
@RequestMapping("/api/enrollment-sheets")
@RequiredArgsConstructor
public class StudyAgendaController {

    private final StudyAgendaService studyAgendaService;
    private final AisAuthorizationService aisAuth;

    @GetMapping
    public List<EnrollmentSheetResponse> getAllSheets(Authentication authentication) {
        if (!aisAuth.isStaff(authentication)) {
            Long studentId = aisAuth.currentStudentId(authentication);
            return studentId == null ? List.of() : List.of(studyAgendaService.getOrCreateSheet(studentId));
        }
        return studyAgendaService.getAllSheets();
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public EnrollmentSheetResponse getStudentSheet(@PathVariable Long studentId) {
        return studyAgendaService.getOrCreateSheet(studentId);
    }

    @PostMapping("/student/{studentId}/submit")
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public EnrollmentSheetResponse submitSheet(@PathVariable Long studentId) {
        return studyAgendaService.submitSheet(studentId);
    }

    @PostMapping("/{sheetId}/decision")
    @PreAuthorize("hasAnyRole('REGISTRAR', 'ADMIN')")
    public EnrollmentSheetResponse decideSheet(
            @PathVariable Long sheetId,
            @Valid @RequestBody SheetDecisionRequest request) {
        return studyAgendaService.decideSheet(sheetId, request.action(), request.comment(), request.actorName());
    }

    public record SheetDecisionRequest(
            @NotBlank String action, // APPROVE, RETURN, REOPEN
            String comment,
            String actorName) {}
}
