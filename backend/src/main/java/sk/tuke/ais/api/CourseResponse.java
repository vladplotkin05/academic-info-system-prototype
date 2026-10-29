package sk.tuke.ais.api;

import sk.tuke.ais.domain.Course;

import java.util.List;

public record CourseResponse(
        Long id, String code, String name, int credits,
        int capacity, long enrolledCount, long freePlaces, boolean full,
        List<String> prerequisites, String type, String semester) {

    public static CourseResponse of(Course c, long enrolledCount) {
        long free = Math.max(0, c.getCapacity() - enrolledCount);
        List<String> prereqCodes = c.getPrerequisites().stream()
                .map(Course::getCode).sorted().toList();
        return new CourseResponse(c.getId(), c.getCode(), c.getName(), c.getCredits(),
                c.getCapacity(), enrolledCount, free, free == 0, prereqCodes, c.getType(), c.getSemester());
    }
}
