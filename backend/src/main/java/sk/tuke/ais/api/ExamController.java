package sk.tuke.ais.api;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import sk.tuke.ais.service.ExamService;

import java.util.List;

@RestController
@RequestMapping("/api/exams")
@RequiredArgsConstructor
public class ExamController {

    private final ExamService examService;

    @GetMapping
    @PreAuthorize("#studentId == null or @aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<ExamResponse> getExams(@RequestParam(required = false) Long studentId) {
        return studentId == null ? examService.getAllExams() : examService.getAvailableExams(studentId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public ExamResponse createExam(@Valid @RequestBody ExamRequest request) {
        return examService.createExam(request);
    }

    @PostMapping("/{examId}/enrollments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #request.studentId())")
    public ExamResponse enroll(@PathVariable Long examId, @Valid @RequestBody ExamEnrollmentRequest request) {
        return examService.enrollToExam(request.studentId(), examId);
    }

    @DeleteMapping("/{examId}/enrollments/{studentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public void unenroll(@PathVariable Long examId, @PathVariable Long studentId) {
        examService.unenrollFromExam(studentId, examId);
    }
}
