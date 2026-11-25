package sk.tuke.ais.api;

import sk.tuke.ais.domain.Student;

/** Študent v zozname pre vyučujúceho (výber podľa mena namiesto ID). */
public record GradeStudentResponse(
        Long studentId,
        String fullName,
        String personalNumber,
        String program) {

    public static GradeStudentResponse from(Student s) {
        String titles = s.getTitles();
        String name = s.getFirstName() + " " + s.getLastName();
        String fullName = (titles != null && !titles.isBlank() && !titles.contains(","))
                ? titles.trim() + " " + name
                : name;
        String faculty = s.getFacultyCode() != null ? s.getFacultyCode() : "FEI";
        String programCode = s.getStudyProgramCode() != null ? s.getStudyProgramCode() : "";
        Integer year = s.getStudyYear();
        String program = faculty + " — " + programCode + (year != null && year > 0 ? " (" + year + ". r.)" : "");
        return new GradeStudentResponse(s.getId(), fullName, s.getPersonalNumber(), program);
    }
}
