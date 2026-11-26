package sk.tuke.ais.api;

public record LoginResponse(
        Long studentId,
        String fullName,
        String personalNumber,
        String role,
        String facultyCode,
        String studyProgramCode,
        Integer studyYear,
        String titles,
        String token) {

    public LoginResponse(Long studentId, String fullName, String personalNumber, String role) {
        this(studentId, fullName, personalNumber, role, "FEI", "INFORMATIKA-ING", 1, null, null);
    }

    public LoginResponse(
            Long studentId,
            String fullName,
            String personalNumber,
            String role,
            String facultyCode,
            String studyProgramCode,
            Integer studyYear,
            String titles) {
        this(studentId, fullName, personalNumber, role, facultyCode, studyProgramCode, studyYear, titles, null);
    }
}
