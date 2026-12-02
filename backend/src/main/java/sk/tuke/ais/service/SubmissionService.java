package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import sk.tuke.ais.api.SubmissionMetadataResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Notification;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.Submission;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.InvalidSubmissionException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.exception.SubmissionNotFoundException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.repository.SubmissionRepository;

import java.io.IOException;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final NotificationRepository notificationRepository;

    @Transactional
    public SubmissionMetadataResponse upload(Long studentId, Long courseId, MultipartFile file,
                                             String assignmentTitle, String studentNote) {
        if (file == null || file.isEmpty()) {
            throw new InvalidSubmissionException("Vyberte súbor na odovzdanie.");
        }
        String fileName = safeFileName(file.getOriginalFilename());
        if (fileName.isBlank()) {
            throw new InvalidSubmissionException("Názov súboru nie je platný.");
        }

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));

        try {
            String contentType = file.getContentType() == null || file.getContentType().isBlank()
                    ? "application/octet-stream" : file.getContentType();
            Submission submission = new Submission(student, course, fileName, contentType, file.getBytes());
            submission.setAssignmentTitle(
                    assignmentTitle != null && !assignmentTitle.isBlank() ? assignmentTitle.trim() : "Semestrálne zadanie");
            if (studentNote != null && !studentNote.isBlank()) {
                submission.setStudentNote(studentNote.trim());
            }
            Submission saved = submissionRepository.save(submission);
            return SubmissionMetadataResponse.from(saved);
        } catch (IOException exception) {
            throw new InvalidSubmissionException("Obsah nahrávaného súboru sa nepodarilo prečítať.");
        }
    }

    @Transactional(readOnly = true)
    public List<SubmissionMetadataResponse> listSubmissions(Long studentId, Long courseId) {
        List<Submission> list;
        if (courseId != null) {
            list = submissionRepository.findAllByCourse_IdOrderByIdDesc(courseId);
        } else if (studentId != null) {
            list = submissionRepository.findAllByStudent_IdOrderByIdDesc(studentId);
        } else {
            list = submissionRepository.findAllByOrderByIdDesc();
        }
        return list.stream().map(SubmissionMetadataResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<SubmissionMetadataResponse> getCourseSubmissions(Long courseId) {
        if (!courseRepository.existsById(courseId)) {
            throw new CourseNotFoundException(courseId);
        }
        return submissionRepository.findAllByCourse_IdOrderByIdDesc(courseId).stream()
                .map(SubmissionMetadataResponse::from).toList();
    }

    @Transactional
    public SubmissionMetadataResponse evaluateSubmission(Long id, Integer points, String feedback) {
        Submission submission = submissionRepository.findWithStudentAndCourseById(id)
                .orElseThrow(() -> new SubmissionNotFoundException(id));
        if (points != null) {
            int clamped = Math.max(0, Math.min(40, points));
            submission.setAwardedPoints(clamped);
        }
        submission.setTeacherFeedback(feedback != null ? feedback.trim() : null);
        Submission saved = submissionRepository.save(submission);

        notificationRepository.save(new Notification(saved.getStudent(),
                "Vaše odovzdané zadanie „" + saved.getFileName() + "“ (" + saved.getCourse().getCode()
                        + ") bolo ohodnotené vyučujúcim: " + (saved.getAwardedPoints() != null ? saved.getAwardedPoints() + " b." : "")));

        return SubmissionMetadataResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public DownloadedFile getSubmissionFile(Long id) {
        Submission s = submissionRepository.findWithStudentAndCourseById(id)
                .orElseThrow(() -> new SubmissionNotFoundException(id));
        byte[] bytes = s.getData() != null ? s.getData().clone() : new byte[0];
        return new DownloadedFile(s.getFileName(), s.getContentType(), bytes);
    }

    public record DownloadedFile(String fileName, String contentType, byte[] data) {}

    private String safeFileName(String originalFileName) {
        if (originalFileName == null) return "";
        String normalized = originalFileName.replace('\\', '/');
        return normalized.substring(normalized.lastIndexOf('/') + 1).trim();
    }
}
