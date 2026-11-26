package sk.tuke.ais.modules.theses;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/theses")
@RequiredArgsConstructor
public class ThesisController {

    private final ThesisService thesisService;

    @GetMapping("/topics")
    public List<ThesisService.ThesisTopicDto> getTopics() {
        return thesisService.getTopics();
    }

    @PostMapping("/topics")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('TEACHER', 'REGISTRAR', 'ADMIN')")
    public ThesisService.ThesisTopicDto createTopic(@RequestBody ThesisService.CreateTopicRequest request) {
        return thesisService.createTopic(request);
    }

    @GetMapping
    public List<ThesisService.ThesisDto> getAllTheses() {
        return thesisService.getAllTheses();
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public ThesisService.ThesisDto getStudentThesis(@PathVariable Long studentId) {
        return thesisService.getStudentThesis(studentId);
    }

    @PostMapping("/topics/{topicId}/assign")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #payload.get('studentId'))")
    public ThesisService.ThesisDto assignTopic(
            @PathVariable Long topicId,
            @RequestBody Map<String, Long> payload) {
        return thesisService.applyAndAssignTopic(topicId, payload.get("studentId"));
    }

    @PostMapping("/{thesisId}/submit")
    @PreAuthorize("@aisAuth.canSubmitThesis(authentication, #thesisId)")
    public ThesisService.ThesisDto submitWork(
            @PathVariable Long thesisId,
            @RequestBody ThesisService.SubmitThesisRequest request) {
        return thesisService.submitThesisWork(thesisId, request);
    }

    @PostMapping(value = "/{thesisId}/upload-pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("@aisAuth.canSubmitThesis(authentication, #thesisId)")
    public ThesisService.ThesisDto uploadPdf(
            @PathVariable Long thesisId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "attachment", required = false) MultipartFile attachment,
            @RequestParam(value = "abstractSk", required = false) String abstractSk,
            @RequestParam(value = "keywords", required = false) String keywords,
            @RequestParam(value = "licenseAccepted", defaultValue = "true") boolean licenseAccepted) {
        return thesisService.uploadThesisPdf(thesisId, file, attachment, abstractSk, keywords, licenseAccepted);
    }

    @GetMapping("/{thesisId}/download-pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long thesisId) {
        ThesisService.DownloadedThesisPdf pdf = thesisService.downloadThesisPdf(thesisId);
        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(pdf.contentType());
        } catch (IllegalArgumentException ex) {
            mediaType = MediaType.APPLICATION_PDF;
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(pdf.fileName().replace("\"", ""), StandardCharsets.UTF_8).build().toString())
                .body(pdf.data());
    }

    @GetMapping(value = "/archive-pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadArchivePdf(
            @RequestParam String titleSk,
            @RequestParam(required = false) String titleEn,
            @RequestParam(defaultValue = "DP") String thesisType,
            @RequestParam(defaultValue = "FEI") String facultyCode,
            @RequestParam(defaultValue = "KPI") String departmentCode,
            @RequestParam(defaultValue = "2025/2026") String academicYear,
            @RequestParam String studentName,
            @RequestParam String supervisorName,
            @RequestParam(required = false) String opponentName,
            @RequestParam String crzpCode,
            @RequestParam(defaultValue = "5.0 %") String similarity,
            @RequestParam(defaultValue = "A") String finalGrade,
            @RequestParam(required = false) String abstractSk,
            @RequestParam(required = false) String keywords,
            @RequestParam(defaultValue = "Praca_CRZP_TUKE.pdf") String fileName) {
        ThesisService.DownloadedThesisPdf pdf = thesisService.generateArchivePdf(
                titleSk, titleEn, thesisType, facultyCode, departmentCode, academicYear,
                studentName, supervisorName, opponentName, crzpCode, similarity, finalGrade,
                abstractSk, keywords, fileName
        );
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(pdf.fileName().replace("\"", ""), StandardCharsets.UTF_8).build().toString())
                .body(pdf.data());
    }

    @PostMapping("/{thesisId}/reviews")
    @PreAuthorize("hasAnyRole('TEACHER', 'REGISTRAR', 'ADMIN')")
    public ThesisService.ThesisDto submitReview(
            @PathVariable Long thesisId,
            @RequestBody ThesisService.SubmitReviewRequest request) {
        return thesisService.submitReview(thesisId, request);
    }

    @PostMapping("/{thesisId}/defense")
    @PreAuthorize("hasAnyRole('TEACHER', 'REGISTRAR', 'ADMIN')")
    public ThesisService.ThesisDto evaluateDefense(
            @PathVariable Long thesisId,
            @RequestBody ThesisService.DefenseEvaluationRequest request) {
        return thesisService.evaluateDefense(thesisId, request);
    }
}
