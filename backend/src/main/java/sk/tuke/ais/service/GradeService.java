package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.GradeResponse;
import sk.tuke.ais.api.GradeRequest;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GradeService {

    private final StudentRepository studentRepository;
    private final GradeRepository gradeRepository;
    private final CourseRepository courseRepository;

    public List<GradeResponse> getStudentGrades(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new StudentNotFoundException(studentId);
        }
        return gradeRepository.findAllByStudent_IdOrderByAcademicYearDescCourse_CodeAsc(studentId)
                .stream().map(GradeResponse::from).toList();
    }

    @Transactional
    public GradeResponse upsertGrade(GradeRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new StudentNotFoundException(request.studentId()));
        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new CourseNotFoundException(request.courseId()));

        Grade grade = gradeRepository.findFirstByStudent_IdAndCourse_IdAndAcademicYear(
                        request.studentId(), request.courseId(), request.academicYear())
                .or(() -> gradeRepository.findFirstByStudent_IdAndCourse_IdOrderByAcademicYearDesc(
                        request.studentId(), request.courseId()))
                .orElse(null);
        if (grade == null) {
            grade = gradeRepository.save(new Grade(student, course, request.gradeValue(), request.academicYear()));
        } else {
            grade.update(request.gradeValue(), request.academicYear());
        }
        return GradeResponse.from(grade);
    }
}
