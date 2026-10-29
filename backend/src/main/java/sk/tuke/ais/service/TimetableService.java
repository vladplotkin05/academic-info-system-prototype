package sk.tuke.ais.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.api.ScheduleUnitResponse;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.ScheduleUnitRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.util.List;
import java.util.Set;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TimetableService {

    private static final ZoneId TIME_ZONE = ZoneId.of("Europe/Bratislava");
    private static final DateTimeFormatter ICAL_DATE_TIME = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
    private static final DateTimeFormatter ICAL_UTC = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");

    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ScheduleUnitRepository scheduleUnitRepository;

    public List<ScheduleUnitResponse> getStudentTimetable(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new StudentNotFoundException(studentId);
        }

        Set<Long> enrolledCourseIds = enrollmentRepository
                .findCourseIdsByStudentIdAndStatus(studentId, EnrollmentStatus.ENROLLED);
        if (enrolledCourseIds.isEmpty()) {
            return List.of();
        }

        return scheduleUnitRepository.findAllForCourses(enrolledCourseIds).stream()
                .map(ScheduleUnitResponse::from)
                .toList();
    }

    /** Vytvorí iCalendar export pre všetky aktuálne zapísané rozvrhové jednotky študenta. */
    public String exportStudentTimetable(Long studentId) {
        List<ScheduleUnitResponse> units = getStudentTimetable(studentId);
        StringBuilder calendar = new StringBuilder("BEGIN:VCALENDAR\r\n")
                .append("VERSION:2.0\r\n")
                .append("PRODID:-//AIS TUKE//Rozvrh//SK\r\n")
                .append("CALSCALE:GREGORIAN\r\n")
                .append("METHOD:PUBLISH\r\n");

        LocalDate today = LocalDate.now(TIME_ZONE);
        String timestamp = ICAL_UTC.format(java.time.Instant.now().atZone(java.time.ZoneOffset.UTC));
        for (ScheduleUnitResponse unit : units) {
            DayOfWeek day = DayOfWeek.valueOf(unit.dayOfWeek());
            LocalDate firstOccurrence = today.with(TemporalAdjusters.nextOrSame(day));
            if (firstOccurrence.equals(today) && LocalTime.now(TIME_ZONE).isAfter(unit.startTime())) {
                firstOccurrence = firstOccurrence.plusWeeks(1);
            }
            LocalDateTime start = LocalDateTime.of(firstOccurrence, unit.startTime());
            LocalDateTime end = LocalDateTime.of(firstOccurrence, unit.endTime());

            calendar.append("BEGIN:VEVENT\r\n")
                    .append("UID:").append(unit.id()).append('-').append(studentId).append("@ais.tuke.sk\r\n")
                    .append("DTSTAMP:").append(timestamp).append("\r\n")
                    .append("DTSTART;TZID=Europe/Bratislava:").append(ICAL_DATE_TIME.format(start)).append("\r\n")
                    .append("DTEND;TZID=Europe/Bratislava:").append(ICAL_DATE_TIME.format(end)).append("\r\n")
                    .append("RRULE:FREQ=WEEKLY;COUNT=13\r\n")
                    .append("SUMMARY:").append(escapeIcal(unit.courseCode() + " – " + unit.courseName())).append("\r\n")
                    .append("LOCATION:").append(escapeIcal(unit.room())).append("\r\n")
                    .append("END:VEVENT\r\n");
        }
        return calendar.append("END:VCALENDAR\r\n").toString();
    }

    private String escapeIcal(String value) {
        return value.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
                .replace("\r\n", "\\n").replace("\n", "\\n").replace("\r", "\\n");
    }
}
