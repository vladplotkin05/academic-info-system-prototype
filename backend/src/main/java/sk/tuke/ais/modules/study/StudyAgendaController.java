package sk.tuke.ais.modules.study;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/enrollment-sheets")
@RequiredArgsConstructor
public class StudyAgendaController {

    private final StudyAgendaService studyAgendaService;

    @GetMapping
    public List<EnrollmentSheetResponse> getAllSheets() {
        return studyAgendaService.getAllSheets();
    }

    @GetMapping("/student/{studentId}")
    public EnrollmentSheetResponse getStudentSheet(@PathVariable Long studentId) {
        return studyAgendaService.getOrCreateSheet(studentId);
    }

    @PostMapping("/student/{studentId}/submit")
    public EnrollmentSheetResponse submitSheet(@PathVariable Long studentId) {
        return studyAgendaService.submitSheet(studentId);
    }

    @PostMapping("/{sheetId}/decision")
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
