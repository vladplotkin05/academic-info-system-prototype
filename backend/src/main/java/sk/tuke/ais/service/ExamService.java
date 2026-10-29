package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.ExamRequest;
import sk.tuke.ais.api.ExamResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Exam;
import sk.tuke.ais.domain.ExamEnrollment;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.ExamEnrollmentConflictException;
import sk.tuke.ais.exception.ExamNotFoundException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.ExamEnrollmentRepository;
import sk.tuke.ais.repository.ExamRepository;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ExamService {

    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ExamRepository examRepository;
    private final ExamEnrollmentRepository examEnrollmentRepository;
    private final CourseRepository courseRepository;

    @Transactional(readOnly = true)
    public List<ExamResponse> getAllExams() {
        return examRepository.findAllByOrderByDateTimeAsc().stream()
                .map(exam -> ExamResponse.from(exam, false))
                .toList();
    }

    @Transactional
    public ExamResponse createExam(ExamRequest request) {
        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new CourseNotFoundException(request.courseId()));
        if (examRepository.existsByCourse_IdAndDateTimeAndRoom(
                request.courseId(), request.dateTime(), request.room())) {
            throw new ExamEnrollmentConflictException("Takýto termín skúšky pre predmet už existuje.");
        }
        Exam exam = examRepository.save(new Exam(course, request.dateTime(), request.room(), request.capacity()));
        return ExamResponse.from(exam, false);
    }

    @Transactional(readOnly = true)
    public List<ExamResponse> getAvailableExams(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new StudentNotFoundException(studentId);
        }
        Set<Long> enrolledCourseIds = enrollmentRepository
                .findCourseIdsByStudentIdAndStatus(studentId, EnrollmentStatus.ENROLLED);
        if (enrolledCourseIds.isEmpty()) return List.of();

        List<Exam> exams = examRepository.findAllByCourse_IdInOrderByDateTimeAsc(enrolledCourseIds);
        if (exams.isEmpty()) return List.of();
        List<Long> examIds = exams.stream().map(Exam::getId).toList();
        Set<Long> enrolledExamIds = examEnrollmentRepository.findExamIdsByStudentAndExamIds(studentId, examIds);
        return exams.stream().map(exam -> ExamResponse.from(exam, enrolledExamIds.contains(exam.getId()))).toList();
    }

    @Transactional
    public ExamResponse enrollToExam(Long studentId, Long examId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        Exam exam = examRepository.findByIdForUpdate(examId)
                .orElseThrow(() -> new ExamNotFoundException(examId));

        boolean enrolledToCourse = enrollmentRepository
                .findCourseIdsByStudentIdAndStatus(studentId, EnrollmentStatus.ENROLLED)
                .contains(exam.getCourse().getId());
        if (!enrolledToCourse) {
            throw new ExamEnrollmentConflictException(
                    "Na skúšku sa môžete prihlásiť len vtedy, ak ste zapísaný na predmet "
                            + exam.getCourse().getCode() + ".");
        }
        if (examEnrollmentRepository.existsByStudent_IdAndExam_Id(studentId, examId)) {
            throw new ExamEnrollmentConflictException("Na tento skúškový termín ste už prihlásený.");
        }
        if (exam.getOccupiedPlaces() >= exam.getCapacity()) {
            throw new ExamEnrollmentConflictException("Kapacita skúškového termínu je naplnená.");
        }

        examEnrollmentRepository.save(new ExamEnrollment(student, exam));
        exam.reservePlace();
        examRepository.save(exam);
        return ExamResponse.from(exam, true);
    }

    @Transactional
    public void unenrollFromExam(Long studentId, Long examId) {
        if (!studentRepository.existsById(studentId)) {
            throw new StudentNotFoundException(studentId);
        }
        Exam exam = examRepository.findByIdForUpdate(examId)
                .orElseThrow(() -> new ExamNotFoundException(examId));
        ExamEnrollment enrollment = examEnrollmentRepository.findByStudent_IdAndExam_Id(studentId, examId)
                .orElseThrow(() -> new ExamEnrollmentConflictException("Na tento skúškový termín nie ste prihlásený."));

        examEnrollmentRepository.delete(enrollment);
        exam.releasePlace();
        examRepository.save(exam);
    }
}
