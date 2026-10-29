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

@Entity
@Table(name = "submissions")
@Getter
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
    }
}
