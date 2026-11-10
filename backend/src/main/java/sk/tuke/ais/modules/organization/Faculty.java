package sk.tuke.ais.modules.organization;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "faculty")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Faculty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "university_id", nullable = false)
    private University university;

    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false)
    private String name;

    public Faculty(University university, String code, String name) {
        this.university = university;
        this.code = code;
        this.name = name;
    }
}
