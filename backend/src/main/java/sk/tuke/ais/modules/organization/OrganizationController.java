package sk.tuke.ais.modules.organization;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.repository.StudentRepository;

import java.util.List;

@RestController
@RequestMapping("/api/organization")
@RequiredArgsConstructor
public class OrganizationController {

    private final UniversityRepository universityRepository;
    private final FacultyRepository facultyRepository;
    private final DepartmentRepository departmentRepository;
    private final StudyProgramRepository studyProgramRepository;
    private final StudentRepository studentRepository;
    private final AuditLogService auditLogService;

    @GetMapping
    @Transactional(readOnly = true)
    public OrganizationOverviewResponse getOverview() {
        University university = universityRepository.findFirstByOrderByIdAsc()
                .orElseGet(() -> new University("Technická univerzita v Košiciach", "00397610"));

        List<OrganizationOverviewResponse.FacultyDto> faculties = facultyRepository.findAllByOrderByCodeAsc().stream()
                .map(f -> new OrganizationOverviewResponse.FacultyDto(f.getId(), f.getCode(), f.getName()))
                .toList();

        List<OrganizationOverviewResponse.DepartmentDto> departments = departmentRepository.findAllByOrderByCodeAsc().stream()
                .map(d -> new OrganizationOverviewResponse.DepartmentDto(
                        d.getId(), d.getCode(), d.getName(), d.getType(),
                        d.getFaculty().getCode(), d.getFaculty().getName()))
                .toList();

        List<OrganizationOverviewResponse.StudyProgramDto> programs = studyProgramRepository.findAllByOrderByCodeAsc().stream()
                .map(p -> new OrganizationOverviewResponse.StudyProgramDto(
                        p.getId(), p.getCode(), p.getName(), p.getDegree(), p.getStudyForm(),
                        p.getStandardLengthYears(), p.getTotalCredits(),
                        p.getFaculty().getCode(), p.getFaculty().getName()))
                .toList();

        return new OrganizationOverviewResponse(
                university.getName(), university.getIco(), faculties, departments, programs);
    }

    @GetMapping("/users")
    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('ADMIN', 'REGISTRAR', 'TEACHER')")
    public List<UserSummaryDto> getUsers() {
        return studentRepository.findAll().stream()
                .map(u -> new UserSummaryDto(
                        u.getId(),
                        u.getPersonalNumber(),
                        u.getFirstName() + " " + u.getLastName(),
                        u.getTitles(),
                        u.getEmail(),
                        u.getRole().name(),
                        u.getFacultyCode(),
                        u.getStudyProgramCode(),
                        u.getStudyYear()
                ))
                .toList();
    }

    @PostMapping("/study-programs")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'REGISTRAR')")
    public OrganizationOverviewResponse.StudyProgramDto createStudyProgram(
            @Valid @RequestBody CreateStudyProgramRequest request) {
        Faculty faculty = facultyRepository.findByCode(request.facultyCode())
                .orElseGet(() -> facultyRepository.findAllByOrderByCodeAsc().getFirst());
        StudyProgram saved = studyProgramRepository.save(new StudyProgram(
                faculty,
                request.code().toUpperCase(),
                request.name(),
                request.degree(),
                request.studyForm(),
                request.standardLengthYears(),
                request.totalCredits()
        ));
        auditLogService.record("ADMIN", "ADMIN", "CREATE_STUDY_PROGRAM", "StudyProgram",
                saved.getCode(), "Vytvorený študijný program " + saved.getName() + " (" + saved.getDegree() + ")", null);
        return new OrganizationOverviewResponse.StudyProgramDto(
                saved.getId(), saved.getCode(), saved.getName(), saved.getDegree(), saved.getStudyForm(),
                saved.getStandardLengthYears(), saved.getTotalCredits(),
                faculty.getCode(), faculty.getName());
    }

    public record UserSummaryDto(
            Long id,
            String personalNumber,
            String fullName,
            String titles,
            String email,
            String role,
            String facultyCode,
            String studyProgramCode,
            Integer studyYear) {}

    public record CreateStudyProgramRequest(
            @NotBlank String facultyCode,
            @NotBlank String code,
            @NotBlank String name,
            @NotBlank String degree,
            @NotBlank String studyForm,
            int standardLengthYears,
            int totalCredits) {}
}
