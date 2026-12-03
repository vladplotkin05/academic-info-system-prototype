package sk.tuke.ais.modules.portal;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sk.tuke.ais.domain.Student;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "dormitory_applications")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DormitoryApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(name = "academic_year", nullable = false, length = 9)
    private String academicYear = "2026/2027";

    @Column(name = "dormitory_name", nullable = false, length = 120)
    private String dormitoryName;

    @Column(name = "room_type", nullable = false, length = 80)
    private String roomType;

    @Column(name = "distance_km", nullable = false)
    private int distanceKm;

    @Column(name = "points_calculated", nullable = false)
    private int pointsCalculated;

    @Column(name = "monthly_price_eur", nullable = false, precision = 6, scale = 2)
    private BigDecimal monthlyPriceEur;

    @Column(name = "deposit_paid", nullable = false)
    private boolean depositPaid = true;

    @Column(nullable = false, length = 30)
    private String status = "PODANA"; // PODANA, SPRACOVANA, PRIDELENE, ZAMIETNUTE, UBYTOVANY

    @Column(name = "assigned_room", length = 40)
    private String assignedRoom;

    /** Funkcia v ŠD: NONE, STUD_RADA, STUD_POLICIA, PC_KLUB, BEST_IAESTE. */
    @Column(name = "org_role", nullable = false, length = 20)
    private String orgRole = "NONE";

    /** Disciplinárny záznam: CLEAN, PRIPOMENUTIE, NAPOMENUTIE_DOGANA, PODMIENECNE_VYLUCENIE. */
    @Column(name = "disciplinary_status", nullable = false, length = 30)
    private String disciplinaryStatus = "CLEAN";

    @Column(name = "fine_eur", nullable = false, precision = 8, scale = 2)
    private BigDecimal fineEur = BigDecimal.ZERO;

    @Column(name = "fine_reason", length = 255)
    private String fineReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public DormitoryApplication(Student student, String academicYear, String dormitoryName,
                                String roomType, int distanceKm, int pointsCalculated,
                                BigDecimal monthlyPriceEur, String status, String assignedRoom) {
        this.student = student;
        this.academicYear = academicYear;
        this.dormitoryName = dormitoryName;
        this.roomType = roomType;
        this.distanceKm = distanceKm;
        this.pointsCalculated = pointsCalculated;
        this.monthlyPriceEur = monthlyPriceEur;
        this.status = status;
        this.assignedRoom = assignedRoom;
        this.createdAt = Instant.now();
    }
}
