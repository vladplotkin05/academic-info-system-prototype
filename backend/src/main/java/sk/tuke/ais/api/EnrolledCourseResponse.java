package sk.tuke.ais.api;

import sk.tuke.ais.domain.Course;

public record EnrolledCourseResponse(Long id, String code, String name) {

    public static EnrolledCourseResponse from(Course course) {
        return new EnrolledCourseResponse(course.getId(), course.getCode(), course.getName());
    }
}
