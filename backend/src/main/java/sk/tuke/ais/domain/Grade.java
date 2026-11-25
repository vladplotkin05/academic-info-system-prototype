package sk.tuke.ais.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "grades", uniqueConstraints =
        @UniqueConstraint(name = "uq_grade_student_course_year",
                columnNames = {"student_id", "course_id", "academic_year"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Grade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "grade_value", nullable = false, length = 16)
    private String gradeValue;

    @Column(nullable = false)
    private Integer percentage;

    @Column(name = "academic_year", nullable = false, length = 9)
    private String academicYear;

    /** Body za priebežné hodnotenie (zápočet), 0 – 40 b. Null pri starších záznamoch. */
    @Column(name = "zapocet_points")
    private Integer zapocetPoints;

    /** Body za záverečnú skúšku, 0 – 60 b. Null ak skúška ešte nebola zapísaná. */
    @Column(name = "skuska_points")
    private Integer skuskaPoints;

    /** True ak je zapísaný zatiaľ len zápočet (pred skúškou). */
    @Column(name = "zapocet_only")
    private Boolean zapocetOnly;

    public static final int ZAPOCET_MAX = 40;
    public static final int ZAPOCET_MIN_TO_PASS = 21;
    public static final int SKUSKA_MAX = 60;

    public Grade(Student student, Course course, Integer percentage, String academicYear) {
        if (student == null || course == null) {
            throw new IllegalArgumentException("Študent a predmet známky sú povinné.");
        }
        validatePercentage(percentage);
        if (academicYear == null || !academicYear.matches("\\d{4}/\\d{4}")) {
            throw new IllegalArgumentException("Akademický rok musí mať formát RRRR/RRRR.");
        }
        this.student = student;
        this.course = course;
        this.percentage = percentage;
        this.gradeValue = gradeFromPercentage(percentage);
        this.academicYear = academicYear;
    }

    public static String gradeFromPercentage(Integer percentage) {
        validatePercentage(percentage);
        if (percentage >= 91) return "A";
        if (percentage >= 81) return "B";
        if (percentage >= 71) return "C";
        if (percentage >= 61) return "D";
        if (percentage >= 51) return "E";
        return "FX";
    }

    private static void validatePercentage(Integer percentage) {
        if (percentage == null || percentage < 0 || percentage > 100) {
            throw new IllegalArgumentException("Percentá musia byť v rozsahu 0 až 100.");
        }
    }

    public void update(Integer percentage, String academicYear) {
        validatePercentage(percentage);
        if (academicYear == null || !academicYear.matches("\\d{4}/\\d{4}")) {
            throw new IllegalArgumentException("Akademický rok musí mať formát RRRR/RRRR.");
        }
        this.percentage = percentage;
        this.gradeValue = gradeFromPercentage(percentage);
        this.academicYear = academicYear;
        this.zapocetPoints = null;
        this.skuskaPoints = null;
        this.zapocetOnly = false;
    }

    /**
     * Zápis hodnotenia rozdeleného na zápočet (0 – 40 b.) a skúšku (0 – 60 b.).
     * <ul>
     *   <li>Len zápočet: známka "Z" (min. 21 b.) alebo "FX".</li>
     *   <li>Zápočet + skúška: súčet bodov = percentá; pri zápočte pod 21 b. je známka FX.</li>
     * </ul>
     */
    public void applyBreakdown(int zapocet, Integer skuska, boolean onlyZapocet) {
        if (zapocet < 0 || zapocet > ZAPOCET_MAX) {
            throw new IllegalArgumentException("Body za zápočet musia byť v rozsahu 0 až 40.");
        }
        if (!onlyZapocet && (skuska == null || skuska < 0 || skuska > SKUSKA_MAX)) {
            throw new IllegalArgumentException("Body za skúšku musia byť v rozsahu 0 až 60.");
        }
        this.zapocetPoints = zapocet;
        this.zapocetOnly = onlyZapocet;
        if (onlyZapocet) {
            this.skuskaPoints = null;
            this.percentage = zapocet;
            this.gradeValue = zapocet >= ZAPOCET_MIN_TO_PASS ? "Z" : "FX";
        } else {
            this.skuskaPoints = skuska;
            int total = Math.min(100, zapocet + skuska);
            this.percentage = total;
            this.gradeValue = zapocet < ZAPOCET_MIN_TO_PASS ? "FX" : gradeFromPercentage(total);
        }
    }
}
