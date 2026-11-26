package sk.tuke.ais.api;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import sk.tuke.ais.service.GradeService;
import sk.tuke.ais.service.PdfExportService;

import java.util.List;

@RestController
@RequestMapping("/api/grades")
@RequiredArgsConstructor
public class GradeController {

    private final GradeService gradeService;
    private final PdfExportService pdfExportService;

    @GetMapping("/students")
    @PreAuthorize("hasAnyRole('TEACHER', 'REGISTRAR', 'ADMIN')")
    public List<GradeStudentResponse> getGradeableStudents() {
        return gradeService.getGradeableStudents();
    }

    @GetMapping("/{studentId}")
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<GradeResponse> getStudentGrades(@PathVariable Long studentId) {
        return gradeService.getStudentGrades(studentId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public GradeResponse upsertGrade(@Valid @RequestBody GradeRequest request) {
        return gradeService.grantGrade(request);
    }

    @GetMapping(value = "/{studentId}/export-pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public ResponseEntity<byte[]> exportStudentGrades(@PathVariable Long studentId) {
        byte[] pdf = pdfExportService.generateStudentGradesPdf(studentId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"vypis_znamok.pdf\"")
                .body(pdf);
    }
}
