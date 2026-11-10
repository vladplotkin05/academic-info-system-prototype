package sk.tuke.ais.modules.organization;

import java.util.List;

public record OrganizationOverviewResponse(
        String universityName,
        String universityIco,
        List<FacultyDto> faculties,
        List<DepartmentDto> departments,
        List<StudyProgramDto> studyPrograms) {

    public record FacultyDto(Long id, String code, String name) {}

    public record DepartmentDto(Long id, String code, String name, String type, String facultyCode, String facultyName) {}

    public record StudyProgramDto(Long id, String code, String name, String degree, String studyForm,
                                  int standardLengthYears, int totalCredits, String facultyCode, String facultyName) {}
}
