package sk.tuke.ais.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.ScheduleUnit;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.ScheduleUnitRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
@Profile("!prod")
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ScheduleUnitRepository scheduleUnitRepository;

    @Override
    @Transactional
    public void run(String... args) {
        Student jana = studentRepository.findByPersonalNumber("AIS2026001")
                .orElseGet(() -> studentRepository.save(new Student("AIS2026001", "Jana", "Uhliarová")));
        studentRepository.findByPersonalNumber("AIS2026002")
                .orElseGet(() -> studentRepository.save(new Student("AIS2026002", "Peter", "Novák")));

        Map<String, Course> courses = new LinkedHashMap<>();
        courses.put("PRO1", getOrCreateCourse("PRO1", "Programovanie I", 6, 30));
        courses.put("PRO2", getOrCreateCourse("PRO2", "Programovanie II", 6, 30));
        courses.put("DBS", getOrCreateCourse("DBS", "Databázové systémy", 5, 24));
        courses.put("SIE1", getOrCreateCourse("SIE1", "Počítačové siete", 5, 28));
        courses.put("OPS1", getOrCreateCourse("OPS1", "Operačné systémy", 6, 26));
        courses.put("MAT1", getOrCreateCourse("MAT1", "Lineárna algebra", 5, 40));
        courses.put("WEB1", getOrCreateCourse("WEB1", "Webové technológie", 5, 22));
        courses.put("FYZ1", getOrCreateCourse("FYZ1", "Fyzika", 4, 35));
        courses.put("ALG1", getOrCreateCourse("ALG1", "Algoritmy a dátové štruktúry", 6, 20));

        courses.get("PRO2").addPrerequisite(courses.get("PRO1"));
        courses.get("SIE1").addPrerequisite(courses.get("PRO2"));
        courses.get("OPS1").addPrerequisite(courses.get("PRO1"));
        courses.get("WEB1").addPrerequisite(courses.get("PRO1"));
        courses.get("ALG1").addPrerequisite(courses.get("PRO2"));
        courseRepository.saveAll(courses.values());

        // Jana má PRO1 absolvovaný. Ostatné testovacie dáta sa pri ďalšom štarte neduplikujú.
        if (enrollmentRepository.findFirstByStudentIdAndCourseIdAndStatusIn(
                jana.getId(), courses.get("PRO1").getId(),
                EnumSet.of(EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED)).isEmpty()) {
            Enrollment janaPro1 = Enrollment.enroll(jana, courses.get("PRO1"));
            janaPro1.complete();
            enrollmentRepository.save(janaPro1);
        }

        ensureSchedule(courses.get("PRO1"), DayOfWeek.WEDNESDAY, "08:00", "09:30", "B32");
        ensureSchedule(courses.get("PRO2"), DayOfWeek.MONDAY, "09:10", "10:40", "B32");
        ensureSchedule(courses.get("DBS"), DayOfWeek.TUESDAY, "10:00", "11:30", "PK6");
        ensureSchedule(courses.get("SIE1"), DayOfWeek.THURSDAY, "12:00", "13:30", "B302");
        ensureSchedule(courses.get("OPS1"), DayOfWeek.FRIDAY, "09:00", "10:30", "B312");
        ensureSchedule(courses.get("MAT1"), DayOfWeek.MONDAY, "11:00", "12:30", "Aula Maxima");
        ensureSchedule(courses.get("WEB1"), DayOfWeek.TUESDAY, "13:00", "14:30", "PK5");
        ensureSchedule(courses.get("FYZ1"), DayOfWeek.WEDNESDAY, "10:00", "11:30", "F204");
        ensureSchedule(courses.get("ALG1"), DayOfWeek.THURSDAY, "09:00", "10:30", "B311");

        log.info("Inicializované predmety a rozvrh: {} predmetov, 9 rozvrhových jednotiek.", courses.size());
    }

    private Course getOrCreateCourse(String code, String name, int credits, int capacity) {
        return courseRepository.findByCode(code)
                .orElseGet(() -> courseRepository.save(new Course(code, name, credits, capacity)));
    }

    private void ensureSchedule(Course course, DayOfWeek day, String start, String end, String room) {
        if (!scheduleUnitRepository.existsByCourse_Id(course.getId())) {
            scheduleUnitRepository.save(new ScheduleUnit(course, day,
                    LocalTime.parse(start), LocalTime.parse(end), room));
        }
    }
}
