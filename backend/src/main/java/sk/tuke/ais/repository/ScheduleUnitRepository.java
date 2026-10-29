package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import sk.tuke.ais.domain.ScheduleUnit;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;

public interface ScheduleUnitRepository extends JpaRepository<ScheduleUnit, Long> {

    boolean existsByCourse_IdAndDayOfWeekAndStartTime(Long courseId, DayOfWeek dayOfWeek, LocalTime startTime);

    @Query("select s from ScheduleUnit s join fetch s.course "
            + "where s.course.id in :courseIds order by s.dayOfWeek, s.startTime")
    List<ScheduleUnit> findAllForCourses(@Param("courseIds") Collection<Long> courseIds);
}
