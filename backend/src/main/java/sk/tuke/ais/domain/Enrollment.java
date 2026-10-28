package sk.tuke.ais.domain;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(name = "enrollments", indexes = {
        @Index(name = "idx_enrollment_student_status", columnList = "student_id, status"),
        @Index(name = "idx_enrollment_course_status", columnList = "course_id, status")
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Enrollment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EnrollmentStatus status;

    @Column(nullable = false, updatable = false)
    private Instant enrolledAt;

    public static Enrollment enroll(Student student, Course course) {
        Enrollment e = new Enrollment();
        e.student = student;
        e.course = course;
        e.status = EnrollmentStatus.ENROLLED;
        e.enrolledAt = Instant.now();
        return e;
    }

    public void complete() {
        if (status != EnrollmentStatus.ENROLLED) {
            throw new IllegalStateException("Absolvovať možno len zapísaný predmet, aktuálny stav: " + status);
        }
        this.status = EnrollmentStatus.COMPLETED;
    }
}
