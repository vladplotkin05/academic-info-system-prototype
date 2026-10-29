package sk.tuke.ais.api;

import sk.tuke.ais.domain.Exam;

import java.time.LocalDateTime;

public record ExamResponse(
        Long id,
        Long courseId,
        String courseCode,
        String courseName,
        LocalDateTime dateTime,
        String room,
        int capacity,
        int occupiedPlaces,
        boolean enrolled) {

    public static ExamResponse from(Exam exam, boolean enrolled) {
        return new ExamResponse(exam.getId(), exam.getCourse().getId(), exam.getCourse().getCode(),
                exam.getCourse().getName(), exam.getDateTime(), exam.getRoom(), exam.getCapacity(),
                exam.getOccupiedPlaces(), enrolled);
    }
}
