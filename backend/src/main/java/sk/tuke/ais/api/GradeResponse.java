package sk.tuke.ais.api;

import sk.tuke.ais.domain.Grade;

public record GradeResponse(
        Long id,
        Long courseId,
        String courseCode,
        String courseName,
        int credits,
        String gradeValue,
        String academicYear) {

    public static GradeResponse from(Grade grade) {
        return new GradeResponse(grade.getId(), grade.getCourse().getId(), grade.getCourse().getCode(),
                grade.getCourse().getName(), grade.getCourse().getCredits(), grade.getGradeValue(),
                grade.getAcademicYear());
    }
}
