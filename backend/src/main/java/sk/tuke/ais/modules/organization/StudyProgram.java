package sk.tuke.ais.modules.organization;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "study_programs")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyProgram {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "faculty_id", nullable = false)
    private Faculty faculty;

    @Column(nullable = false, unique = true, length = 30)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 20)
    private String degree; // Bc., Ing., PhD.

    @Column(name = "study_form", nullable = false, length = 20)
    private String studyForm = "DENNA";

    @Column(name = "standard_length_years", nullable = false)
    private int standardLengthYears = 3;

    @Column(name = "total_credits", nullable = false)
    private int totalCredits = 180;

    public StudyProgram(Faculty faculty, String code, String name, String degree,
                        String studyForm, int standardLengthYears, int totalCredits) {
        this.faculty = faculty;
        this.code = code;
        this.name = name;
        this.degree = degree;
        this.studyForm = studyForm;
        this.standardLengthYears = standardLengthYears;
        this.totalCredits = totalCredits;
    }
}
