package sk.tuke.ais.modules.portal;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Student;

import java.time.Instant;

@Entity
@Table(name = "course_surveys", uniqueConstraints =
        @UniqueConstraint(name = "uq_survey_student_course_year", columnNames = {"student_id", "course_id", "academic_year"}))
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CourseSurvey {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "academic_year", nullable = false, length = 9)
    private String academicYear = "2026/2027";

    @Column(name = "teaching_quality", nullable = false)
    private int teachingQuality;

    @Column(name = "materials_quality", nullable = false)
    private int materialsQuality;

    @Column(name = "difficulty_level", nullable = false)
    private int difficultyLevel;

    @Column(columnDefinition = "TEXT")
    private String comment;

    @Column(nullable = false)
    private boolean anonymous = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public CourseSurvey(Student student, Course course, String academicYear,
                        int teachingQuality, int materialsQuality, int difficultyLevel,
                        String comment, boolean anonymous) {
        this.student = student;
        this.course = course;
        this.academicYear = academicYear;
        this.teachingQuality = teachingQuality;
        this.materialsQuality = materialsQuality;
        this.difficultyLevel = difficultyLevel;
        this.comment = comment;
        this.anonymous = anonymous;
        this.createdAt = Instant.now();
    }
}
