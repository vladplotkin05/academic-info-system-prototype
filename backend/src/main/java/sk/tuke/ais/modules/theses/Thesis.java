package sk.tuke.ais.modules.theses;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sk.tuke.ais.domain.Student;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "theses")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Thesis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "topic_id", nullable = false, unique = true)
    private ThesisTopic topic;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supervisor_id", nullable = false)
    private Student supervisor;

    @Column(name = "opponent_name", length = 150)
    private String opponentName;

    @Column(nullable = false, length = 40)
    private String status = "ZADANA";
    // PRIHLASENA, ZADANA, V_RIESENI, ODOVZDANA, V_KONTROLE_CRZP, PRIPRAVENA_NA_OBHAJOBU, OBHAJENA, NEOBHAJENA

    @Column(name = "abstract_sk", columnDefinition = "TEXT")
    private String abstractSk;

    @Column(length = 255)
    private String keywords;

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "pdf_data", columnDefinition = "bytea")
    private byte[] pdfData;

    @Column(name = "pdf_content_type", length = 120)
    private String pdfContentType;

    @Column(name = "pdf_size_bytes")
    private Long pdfSizeBytes;

    @Column(name = "attachment_file_name", length = 255)
    private String attachmentFileName;

    @Column(name = "license_accepted")
    private Boolean licenseAccepted = Boolean.TRUE;

    @Column(name = "crzp_external_id", length = 60)
    private String crzpExternalId;

    @Column(name = "plagiarism_score", precision = 5, scale = 2)
    private BigDecimal plagiarismScore;

    @Column(name = "supervisor_review", columnDefinition = "TEXT")
    private String supervisorReview;

    @Column(name = "supervisor_grade", length = 2)
    private String supervisorGrade;

    @Column(name = "opponent_review", columnDefinition = "TEXT")
    private String opponentReview;

    @Column(name = "opponent_grade", length = 2)
    private String opponentGrade;

    @Column(name = "defense_date")
    private LocalDateTime defenseDate;

    @Column(name = "defense_room", length = 50)
    private String defenseRoom;

    @Column(name = "final_grade", length = 2)
    private String finalGrade;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Thesis(ThesisTopic topic, Student student, Student supervisor, String status) {
        this.topic = topic;
        this.student = student;
        this.supervisor = supervisor;
        this.status = status;
        this.opponentName = "Ing. Lucia Šimková, PhD.";
        this.updatedAt = Instant.now();
    }
}
