package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.GradeRequest;
import sk.tuke.ais.api.GradeResponse;
import sk.tuke.ais.api.GradeStudentResponse;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.StudentRole;
import sk.tuke.ais.exception.CourseNotFoundException;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.Comparator;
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

    /** Zoznam všetkých študentov (rola STUDENT) pre výber podľa mena vo formulári vyučujúceho. */
    public List<GradeStudentResponse> getGradeableStudents() {
        return studentRepository.findAll().stream()
                .filter(s -> s.getRole() == null || s.getRole() == StudentRole.STUDENT)
                .sorted(Comparator.comparing(Student::getLastName, Comparator.nullsLast(String::compareTo))
                        .thenComparing(Student::getFirstName, Comparator.nullsLast(String::compareTo)))
                .map(GradeStudentResponse::from)
                .toList();
    }

    @Transactional
    public GradeResponse grantGrade(GradeRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new StudentNotFoundException(request.studentId()));
        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new CourseNotFoundException(request.courseId()));

        boolean hasBreakdown = request.zapocetPoints() != null;
        if (!hasBreakdown && request.percentage() == null) {
            throw new IllegalArgumentException("Zadajte body za zápočet / skúšku alebo celkové percentá.");
        }
        boolean onlyZapocet = Boolean.TRUE.equals(request.zapocetOnly());
        if (hasBreakdown && !onlyZapocet && request.skuskaPoints() == null) {
            throw new IllegalArgumentException("Zadajte body za skúšku (0 – 60 b.) alebo zvoľte režim „len zápočet“.");
        }

        Grade grade = gradeRepository.findFirstByStudent_IdAndCourse_IdAndAcademicYear(
                        request.studentId(), request.courseId(), request.academicYear())
                .or(() -> gradeRepository.findFirstByStudent_IdAndCourse_IdOrderByAcademicYearDesc(
                        request.studentId(), request.courseId()))
                .orElse(null);

        int initialPercentage = hasBreakdown
                ? Math.min(100, request.zapocetPoints() + (request.skuskaPoints() != null ? request.skuskaPoints() : 0))
                : request.percentage();

        if (grade == null) {
            grade = new Grade(student, course, initialPercentage, request.academicYear());
        } else {
            grade.update(initialPercentage, request.academicYear());
        }
        if (hasBreakdown) {
            grade.applyBreakdown(request.zapocetPoints(), request.skuskaPoints(), onlyZapocet);
        }
        grade = gradeRepository.save(grade);
        return GradeResponse.from(grade);
    }
}
