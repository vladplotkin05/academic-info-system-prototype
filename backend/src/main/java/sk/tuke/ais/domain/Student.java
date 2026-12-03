package sk.tuke.ais.domain;

import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "students")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @EqualsAndHashCode.Include
    @Column(nullable = false, unique = true, length = 20)
    private String personalNumber;

    @Column(nullable = false, length = 100)
    private String firstName;

    @Column(nullable = false, length = 100)
    private String lastName;

    @Column(nullable = false, length = 255)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StudentRole role = StudentRole.STUDENT;

    @Column(length = 255)
    private String email;

    @Column(length = 24)
    private String phone;

    @Column(length = 34)
    private String iban;

    @Column(length = 100)
    private String titles;

    @Column(name = "study_program_code", length = 30)
    private String studyProgramCode = "INFORMATIKA-BC";

    @Column(name = "study_year")
    private Integer studyYear = 2;

    @Column(name = "faculty_code", length = 20)
    private String facultyCode = "FEI";

    public Student(String personalNumber, String firstName, String lastName, String password) {
        this.personalNumber = personalNumber;
        this.firstName = firstName;
        this.lastName = lastName;
        this.password = password;
        this.role = StudentRole.STUDENT;
        this.studyProgramCode = "INFORMATIKA-BC";
        this.studyYear = 2;
        this.facultyCode = "FEI";
    }
}
