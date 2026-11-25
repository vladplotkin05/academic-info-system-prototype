package sk.tuke.ais.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "submissions")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "content_type", nullable = false, length = 150)
    private String contentType;

    @Lob
    @Column(nullable = false, columnDefinition = "oid")
    private byte[] data;

    @Column(name = "assignment_title", length = 200)
    private String assignmentTitle;

    @Column(name = "student_note", length = 600)
    private String studentNote;

    @Column(name = "file_size_bytes")
    private Long fileSizeBytes;

    @Column(name = "awarded_points")
    private Integer awardedPoints;

    @Column(name = "teacher_feedback", length = 600)
    private String teacherFeedback;

    @Column(name = "submitted_at")
    private Instant submittedAt = Instant.now();

    public Submission(Student student, Course course, String fileName, String contentType, byte[] data) {
        if (student == null || course == null || fileName == null || fileName.isBlank()
                || contentType == null || contentType.isBlank() || data == null || data.length == 0) {
            throw new IllegalArgumentException("Študent, predmet a neprázdny súbor sú povinné.");
        }
        this.student = student;
        this.course = course;
        this.fileName = fileName;
        this.contentType = contentType;
        this.data = data.clone();
        this.fileSizeBytes = (long) data.length;
        this.submittedAt = Instant.now();
    }
}
