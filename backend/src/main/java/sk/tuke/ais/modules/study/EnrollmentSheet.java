package sk.tuke.ais.modules.study;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sk.tuke.ais.domain.Student;

import java.time.Instant;

@Entity
@Table(name = "enrollment_sheets", uniqueConstraints =
        @UniqueConstraint(name = "uq_enrollment_sheet_student_year", columnNames = {"student_id", "academic_year"}))
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EnrollmentSheet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(name = "academic_year", nullable = false, length = 9)
    private String academicYear;

    @Column(name = "study_year", nullable = false)
    private int studyYear = 2;

    @Column(nullable = false, length = 30)
    private String status = "DRAFT"; // DRAFT, ODOSLANY, SCHVALENY, VRATENY, OTVORENY_REFERENTOM

    @Column(name = "registrar_comment", length = 500)
    private String registrarComment;

    @Column(name = "signed_by", length = 150)
    private String signedBy;

    @Column(name = "signed_at")
    private Instant signedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public EnrollmentSheet(Student student, String academicYear, int studyYear) {
        this.student = student;
        this.academicYear = academicYear;
        this.studyYear = studyYear;
        this.status = "DRAFT";
        this.updatedAt = Instant.now();
    }

    public void submit() {
        this.status = "ODOSLANY";
        this.updatedAt = Instant.now();
    }

    public void approve(String registrarName, String comment) {
        this.status = "SCHVALENY";
        this.signedBy = registrarName;
        this.signedAt = Instant.now();
        this.registrarComment = comment;
        this.updatedAt = Instant.now();
    }

    public void returnToStudent(String comment) {
        this.status = "VRATENY";
        this.registrarComment = comment;
        this.updatedAt = Instant.now();
    }

    public void reopenByRegistrar(String reason) {
        this.status = "OTVORENY_REFERENTOM";
        this.registrarComment = reason;
        this.updatedAt = Instant.now();
    }
}
