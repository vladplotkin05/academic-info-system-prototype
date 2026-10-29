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

    @Column(nullable = false, length = 40)
    private String type = "Povinné";

    @Column(nullable = false, length = 40)
    private String semester = "Zimný semester";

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
        this.type = "Povinné";
        this.semester = "Zimný semester";
    }

    public void addPrerequisite(Course prerequisite) {
        if (this.equals(prerequisite)) {
            throw new IllegalArgumentException("Predmet nemôže byť prerekvizitou sám sebe.");
        }
        prerequisites.add(prerequisite);
    }
}
