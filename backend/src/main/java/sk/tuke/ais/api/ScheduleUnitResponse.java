package sk.tuke.ais.api;

import sk.tuke.ais.domain.ScheduleUnit;

import java.time.LocalTime;

public record ScheduleUnitResponse(
        Long id,
        Long courseId,
        String courseCode,
        String courseName,
        String dayOfWeek,
        LocalTime startTime,
        LocalTime endTime,
        String room) {

    public static ScheduleUnitResponse from(ScheduleUnit unit) {
        return new ScheduleUnitResponse(
                unit.getId(),
                unit.getCourse().getId(),
                unit.getCourse().getCode(),
                unit.getCourse().getName(),
                unit.getDayOfWeek().name(),
                unit.getStartTime(),
                unit.getEndTime(),
                unit.getRoom());
    }
}
