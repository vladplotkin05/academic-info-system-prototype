package sk.tuke.ais.modules.portal;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sk.tuke.ais.domain.Student;

import java.time.Instant;

@Entity
@Table(name = "student_requests")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudentRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(name = "request_type", nullable = false, length = 80)
    private String requestType;

    @Column(nullable = false, length = 220)
    private String subject;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String reason;

    @Column(name = "academic_year", nullable = false, length = 16)
    private String academicYear = "2026/2027";

    @Column(nullable = false, length = 30)
    private String status = "PODANA";

    @Column(name = "registrar_comment", columnDefinition = "TEXT")
    private String registrarComment;

    @Column(name = "decided_by", length = 140)
    private String decidedBy;

    @Column(name = "decision_code", length = 60)
    private String decisionCode;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "decided_at")
    private Instant decidedAt;

    public StudentRequest(Student student, String requestType, String subject, String reason, String academicYear) {
        this.student = student;
        this.requestType = requestType;
        this.subject = subject;
        this.reason = reason;
        this.academicYear = academicYear != null ? academicYear : "2026/2027";
        this.status = "PODANA";
        this.createdAt = Instant.now();
    }
}
