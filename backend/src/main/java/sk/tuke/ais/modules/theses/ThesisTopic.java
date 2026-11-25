package sk.tuke.ais.modules.theses;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sk.tuke.ais.domain.Student;

import java.time.Instant;

@Entity
@Table(name = "thesis_topics")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ThesisTopic {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title_sk", nullable = false, length = 255)
    private String titleSk;

    @Column(name = "title_en", nullable = false, length = 255)
    private String titleEn;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "thesis_type", nullable = false, length = 10)
    private String thesisType; // BP, DP, DizP

    @Column(name = "program_code", nullable = false, length = 30)
    private String programCode;

    @Column(name = "department_code", nullable = false, length = 20)
    private String departmentCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supervisor_id", nullable = false)
    private Student supervisor;

    @Column(name = "academic_year", nullable = false, length = 9)
    private String academicYear = "2026/2027";

    @Column(name = "faculty_code", length = 16)
    private String facultyCode = "FEI";

    @Column(name = "technologies", length = 255)
    private String technologies;

    @Column(nullable = false, length = 30)
    private String status = "ZVEREJNENA"; // NAVRHNUTA, SCHVALENA_KATEDROU, ZVEREJNENA, PRIDELENA, VRATENA, UZAVRETA

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public ThesisTopic(String titleSk, String titleEn, String description, String thesisType,
                       String programCode, String departmentCode, Student supervisor, String status) {
        this.titleSk = titleSk;
        this.titleEn = titleEn;
        this.description = description;
        this.thesisType = thesisType;
        this.programCode = programCode;
        this.departmentCode = departmentCode;
        this.supervisor = supervisor;
        this.status = status;
        this.createdAt = Instant.now();
    }
}
