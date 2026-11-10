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

    @Column(nullable = false)
    private Integer percentage;

    @Column(name = "academic_year", nullable = false, length = 9)
    private String academicYear;

    public Grade(Student student, Course course, Integer percentage, String academicYear) {
        if (student == null || course == null) {
            throw new IllegalArgumentException("Študent a predmet známky sú povinné.");
        }
        validatePercentage(percentage);
        if (academicYear == null || !academicYear.matches("\\d{4}/\\d{4}")) {
            throw new IllegalArgumentException("Akademický rok musí mať formát RRRR/RRRR.");
        }
        this.student = student;
        this.course = course;
        this.percentage = percentage;
        this.gradeValue = gradeFromPercentage(percentage);
        this.academicYear = academicYear;
    }

    public static String gradeFromPercentage(Integer percentage) {
        validatePercentage(percentage);
        if (percentage >= 91) return "A";
        if (percentage >= 81) return "B";
        if (percentage >= 71) return "C";
        if (percentage >= 61) return "D";
        if (percentage >= 51) return "E";
        return "FX";
    }

    private static void validatePercentage(Integer percentage) {
        if (percentage == null || percentage < 0 || percentage > 100) {
            throw new IllegalArgumentException("Percentá musia byť v rozsahu 0 až 100.");
        }
    }

    public void update(Integer percentage, String academicYear) {
        validatePercentage(percentage);
        if (academicYear == null || !academicYear.matches("\\d{4}/\\d{4}")) {
            throw new IllegalArgumentException("Akademický rok musí mať formát RRRR/RRRR.");
        }
        this.percentage = percentage;
        this.gradeValue = gradeFromPercentage(percentage);
        this.academicYear = academicYear;
    }
}
