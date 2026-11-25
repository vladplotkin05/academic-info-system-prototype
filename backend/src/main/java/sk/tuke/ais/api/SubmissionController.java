package sk.tuke.ais.api;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import sk.tuke.ais.service.SubmissionService;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/submissions")
@RequiredArgsConstructor
public class SubmissionController {

    private final SubmissionService submissionService;

    @GetMapping
    public List<SubmissionMetadataResponse> listSubmissions(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long courseId) {
        return submissionService.listSubmissions(studentId, courseId);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SubmissionMetadataResponse upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("studentId") Long studentId,
            @RequestParam("courseId") Long courseId,
            @RequestParam(value = "assignmentTitle", required = false) String assignmentTitle,
            @RequestParam(value = "studentNote", required = false) String studentNote) {
        return submissionService.upload(studentId, courseId, file, assignmentTitle, studentNote);
    }

    @GetMapping("/course/{courseId}")
    public List<SubmissionMetadataResponse> getCourseSubmissions(@PathVariable Long courseId) {
        return submissionService.getCourseSubmissions(courseId);
    }

    @PostMapping("/{id}/evaluate")
    public SubmissionMetadataResponse evaluateSubmission(
            @PathVariable Long id,
            @RequestBody EvaluateSubmissionRequest request) {
        return submissionService.evaluateSubmission(id, request.points(), request.feedback());
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(@PathVariable Long id) {
        SubmissionService.DownloadedFile file = submissionService.getSubmissionFile(id);
        MediaType contentType;
        try {
            contentType = MediaType.parseMediaType(file.contentType());
        } catch (IllegalArgumentException exception) {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }
        String fileName = file.fileName().replace("\"", "");
        return ResponseEntity.ok()
                .contentType(contentType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(fileName, StandardCharsets.UTF_8).build().toString())
                .body(file.data());
    }

    public record EvaluateSubmissionRequest(Integer points, String feedback) {}
}
