package sk.tuke.ais.modules.portal;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sk.tuke.ais.domain.Student;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "finance_records")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FinanceRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(nullable = false, length = 30)
    private String type; // POPLATOK, STIPENDIUM, ROZHODNUTIE

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(name = "amount_eur", nullable = false, precision = 8, scale = 2)
    private BigDecimal amountEur;

    @Column(name = "variable_symbol", nullable = false, length = 30)
    private String variableSymbol;

    @Column(nullable = false, length = 40)
    private String iban = "SK45 8180 0000 0070 0012 3456";

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(nullable = false, length = 30)
    private String status; // NEUHRADENE, UHRADENE, VYPLATENE, DORUCENE

    @Column(name = "document_code", length = 60)
    private String documentCode;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public FinanceRecord(Student student, String type, String title, String description,
                         BigDecimal amountEur, String variableSymbol, LocalDate dueDate,
                         String status, String documentCode) {
        this.student = student;
        this.type = type;
        this.title = title;
        this.description = description;
        this.amountEur = amountEur;
        this.variableSymbol = variableSymbol;
        this.dueDate = dueDate;
        this.status = status;
        this.documentCode = documentCode;
        this.createdAt = Instant.now();
    }
}
