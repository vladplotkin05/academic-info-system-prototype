package sk.tuke.ais.domain;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "courses")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Biznis kľúč: unikátny a nemenný, preto sa používa v equals/hashCode. */
    @EqualsAndHashCode.Include
    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private int credits;

    /** Maximálny počet súčasne zapísaných študentov. */
    @Column(nullable = false)
    private int capacity;

    @Column(name = "midterm_max_points", nullable = false)
    private Integer midtermMaxPoints = 40;

    @Column(name = "final_exam_max_points", nullable = false)
    private Integer finalExamMaxPoints = 60;

    @Column(nullable = false, length = 40)
    private String type = "Povinné"; // P = Povinné, PV = Povinne voliteľné, V = Výberové

    @Column(nullable = false, length = 40)
    private String semester = "Zimný semester";

    @Column(name = "department_code", length = 20)
    private String departmentCode = "KPI";

    @Column(name = "teacher_name", length = 150)
    private String teacherName = "doc. Ing. Peter Skúšobný, PhD.";

    @Column(name = "recommended_year")
    private Integer recommendedYear = 2;

    /** Spôsob ukončenia podľa MAIS TUKE: PS (Predmet so skúškou), PZP (Práca/Projekt), KZ (Klasifikovaný zápočet), Z (Zápočet). */
    @Column(name = "completion_type", nullable = false, length = 15)
    private String completionType = "PS";

    /** Profilový predmet študijného programu (v MAIS označované ako PP). */
    @Column(name = "is_profile_course", nullable = false)
    private boolean profileCourse = true;

    @Column(name = "faculty_code", nullable = false, length = 20)
    private String facultyCode = "FEI";

    /** Self-referencing M:N. Predmety, ktoré musí študent mať COMPLETED. */
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "course_prerequisites",
            joinColumns = @JoinColumn(name = "course_id"),
            inverseJoinColumns = @JoinColumn(name = "prerequisite_id"))
    private Set<Course> prerequisites = new HashSet<>();

    public Course(String code, String name, int credits, int capacity) {
        if (capacity < 1) {
            throw new IllegalArgumentException("Kapacita predmetu musí byť aspoň 1.");
        }
        this.code = code;
        this.name = name;
        this.credits = credits;
        this.capacity = capacity;
        this.midtermMaxPoints = 40;
        this.finalExamMaxPoints = 60;
        this.type = "Povinné";
        this.semester = "Zimný semester";
        this.departmentCode = "KPI";
        this.teacherName = "doc. Ing. Peter Skúšobný, PhD.";
        this.recommendedYear = 2;
        this.completionType = "PS";
        this.profileCourse = true;
        this.facultyCode = "FEI";
    }

    public void addPrerequisite(Course prerequisite) {
        if (this.equals(prerequisite)) {
            throw new IllegalArgumentException("Predmet nemôže byť prerekvizitou sám sebe.");
        }
        prerequisites.add(prerequisite);
    }
}
