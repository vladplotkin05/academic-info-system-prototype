package sk.tuke.ais.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "grades", uniqueConstraints =
        @UniqueConstraint(name = "uq_grade_student_course_year",
                columnNames = {"student_id", "course_id", "academic_year"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Grade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "grade_value", nullable = false, length = 2)
    private String gradeValue;

    @Column(name = "academic_year", nullable = false, length = 9)
    private String academicYear;

    public Grade(Student student, Course course, String gradeValue, String academicYear) {
        if (student == null || course == null) {
            throw new IllegalArgumentException("Študent a predmet známky sú povinné.");
        }
        if (!isValidGradeValue(gradeValue)) {
            throw new IllegalArgumentException("Známka musí byť A, B, C, D, E alebo FX.");
        }
        if (academicYear == null || !academicYear.matches("\\d{4}/\\d{4}")) {
            throw new IllegalArgumentException("Akademický rok musí mať formát RRRR/RRRR.");
        }
        this.student = student;
        this.course = course;
        this.gradeValue = gradeValue;
        this.academicYear = academicYear;
    }

    public static boolean isValidGradeValue(String value) {
        return "A".equals(value) || "B".equals(value) || "C".equals(value)
                || "D".equals(value) || "E".equals(value) || "FX".equals(value);
    }

    public void update(String gradeValue, String academicYear) {
        if (!isValidGradeValue(gradeValue)) {
            throw new IllegalArgumentException("Známka musí byť A, B, C, D, E alebo FX.");
        }
        if (academicYear == null || !academicYear.matches("\\d{4}/\\d{4}")) {
            throw new IllegalArgumentException("Akademický rok musí mať formát RRRR/RRRR.");
        }
        this.gradeValue = gradeValue;
        this.academicYear = academicYear;
    }
}
