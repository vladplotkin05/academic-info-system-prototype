package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import sk.tuke.ais.api.SubmissionMetadataResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.Submission;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.InvalidSubmissionException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.exception.SubmissionNotAllowedException;
import sk.tuke.ais.exception.SubmissionNotFoundException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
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
    private final EnrollmentRepository enrollmentRepository;

    @Transactional
    public SubmissionMetadataResponse upload(Long studentId, Long courseId, MultipartFile file) {
        if (file == null || file.isEmpty()) throw new InvalidSubmissionException("Vyberte súbor na odovzdanie.");
        String fileName = safeFileName(file.getOriginalFilename());
        if (fileName.isBlank()) throw new InvalidSubmissionException("Názov súboru nie je platný.");

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        boolean enrolled = enrollmentRepository.findFirstByStudentIdAndCourseIdAndStatusIn(
                studentId, courseId, List.of(EnrollmentStatus.ENROLLED)).isPresent();
        if (!enrolled) throw new SubmissionNotAllowedException();

        try {
            String contentType = file.getContentType() == null || file.getContentType().isBlank()
                    ? "application/octet-stream" : file.getContentType();
            Submission saved = submissionRepository.save(new Submission(student, course, fileName,
                    contentType, file.getBytes()));
            return SubmissionMetadataResponse.from(saved);
        } catch (IOException exception) {
            throw new InvalidSubmissionException("Obsah nahrávaného súboru sa nepodarilo prečítať.");
        }
    }

    @Transactional(readOnly = true)
    public List<SubmissionMetadataResponse> getCourseSubmissions(Long courseId) {
        if (!courseRepository.existsById(courseId)) throw new CourseNotFoundException(courseId);
        return submissionRepository.findAllByCourse_IdOrderByIdDesc(courseId).stream()
                .map(SubmissionMetadataResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public Submission getSubmission(Long id) {
        return submissionRepository.findWithStudentAndCourseById(id)
                .orElseThrow(() -> new SubmissionNotFoundException(id));
    }

    private String safeFileName(String originalFileName) {
        if (originalFileName == null) return "";
        String normalized = originalFileName.replace('\\', '/');
        return normalized.substring(normalized.lastIndexOf('/') + 1).trim();
    }
}
