package sk.tuke.ais.api;

public record LoginResponse(
        Long studentId,
        String fullName,
        String personalNumber,
        String role,
        String facultyCode,
        String studyProgramCode,
        Integer studyYear,
        String titles) {

    public LoginResponse(Long studentId, String fullName, String personalNumber, String role) {
        this(studentId, fullName, personalNumber, role, "FEI", "INFORMATIKA-ING", 1, null);
    }
}
