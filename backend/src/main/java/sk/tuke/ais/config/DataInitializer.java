package sk.tuke.ais.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.domain.Exam;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.ScheduleUnit;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.StudentRole;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.ExamRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.ScheduleUnitRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.LocalDateTime;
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
    private final ExamRepository examRepository;
    private final GradeRepository gradeRepository;
    private final ScheduleUnitRepository scheduleUnitRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        Student jana = studentRepository.findByPersonalNumber("AIS2026001")
                .orElseGet(() -> new Student("AIS2026001", "Jana", "Uhliarová", passwordEncoder.encode("heslo123")));
        if (!passwordEncoder.matches("heslo123", jana.getPassword())) {
            jana.setPassword(passwordEncoder.encode("heslo123"));
        }
        studentRepository.save(jana);
        Student peter = studentRepository.findByPersonalNumber("AIS2026002")
                .orElseGet(() -> new Student("AIS2026002", "Peter", "Novák", passwordEncoder.encode("heslo123")));
        if (!passwordEncoder.matches("heslo123", peter.getPassword())) {
            peter.setPassword(passwordEncoder.encode("heslo123"));
        }
        studentRepository.save(peter);

        Student admin = studentRepository.findByPersonalNumber("ADMIN")
                .orElseGet(() -> new Student("ADMIN", "AIS", "Administrátor", passwordEncoder.encode("admin123")));
        if (!passwordEncoder.matches("admin123", admin.getPassword())) {
            admin.setPassword(passwordEncoder.encode("admin123"));
        }
        admin.setRole(StudentRole.ADMIN);
        studentRepository.save(admin);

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

        ensureGrade(jana, courses.get("PRO1"), "A", "2024/2025");
        ensureGrade(jana, courses.get("FYZ1"), "FX", "2024/2025");
        ensureGrade(jana, courses.get("MAT1"), "B", "2024/2025");
        ensureGrade(peter, courses.get("DBS"), "C", "2024/2025");
        ensureGrade(peter, courses.get("PRO1"), "FX", "2024/2025");

        ensureSchedule(courses.get("PRO1"), DayOfWeek.WEDNESDAY, "08:00", "09:30", "B32");
        ensureSchedule(courses.get("PRO2"), DayOfWeek.MONDAY, "09:10", "10:40", "B32");
        ensureSchedule(courses.get("DBS"), DayOfWeek.TUESDAY, "10:00", "11:30", "PK6");
        ensureSchedule(courses.get("SIE1"), DayOfWeek.THURSDAY, "12:00", "13:30", "B302");
        ensureSchedule(courses.get("OPS1"), DayOfWeek.FRIDAY, "09:00", "10:30", "B312");
        ensureSchedule(courses.get("MAT1"), DayOfWeek.MONDAY, "11:00", "12:30", "Aula Maxima");
        ensureSchedule(courses.get("WEB1"), DayOfWeek.TUESDAY, "13:00", "14:30", "PK5");
        ensureSchedule(courses.get("FYZ1"), DayOfWeek.WEDNESDAY, "10:00", "11:30", "F204");
        ensureSchedule(courses.get("ALG1"), DayOfWeek.THURSDAY, "09:00", "10:30", "B311");

        // Druhá týždenná jednotka pre predmety – menšie učebne a laboratóriá na cvičenia.
        ensureSchedule(courses.get("PRO1"), DayOfWeek.TUESDAY, "08:00", "09:30", "L9");
        ensureSchedule(courses.get("PRO2"), DayOfWeek.THURSDAY, "13:30", "15:00", "L9");
        ensureSchedule(courses.get("DBS"), DayOfWeek.WEDNESDAY, "13:30", "15:00", "PK6");
        ensureSchedule(courses.get("SIE1"), DayOfWeek.MONDAY, "13:30", "15:00", "Aula Maxima");
        ensureSchedule(courses.get("OPS1"), DayOfWeek.TUESDAY, "15:00", "16:30", "B312");
        ensureSchedule(courses.get("MAT1"), DayOfWeek.FRIDAY, "11:00", "12:30", "Aula Maxima");
        ensureSchedule(courses.get("WEB1"), DayOfWeek.FRIDAY, "13:30", "15:00", "PK5");
        ensureSchedule(courses.get("FYZ1"), DayOfWeek.THURSDAY, "15:30", "17:00", "F204");
        ensureSchedule(courses.get("ALG1"), DayOfWeek.MONDAY, "15:30", "17:00", "L9");

        ensureExam(courses.get("PRO1"), "2026-11-16T09:00", "B32", 30);
        ensureExam(courses.get("PRO1"), "2026-11-19T13:00", "Aula Maxima", 45);
        ensureExam(courses.get("DBS"), "2026-11-23T13:00", "PK6", 24);
        ensureExam(courses.get("DBS"), "2026-11-26T09:00", "Aula Maxima", 40);
        ensureExam(courses.get("MAT1"), "2026-11-30T10:30", "Aula Maxima", 40);

        log.info("Inicializované predmety a týždenný rozvrh: {} predmetov s prednáškami a cvičeniami.", courses.size());
    }

    private Course getOrCreateCourse(String code, String name, int credits, int capacity) {
        return courseRepository.findByCode(code)
                .orElseGet(() -> courseRepository.save(new Course(code, name, credits, capacity)));
    }

    private void ensureSchedule(Course course, DayOfWeek day, String start, String end, String room) {
        LocalTime startTime = LocalTime.parse(start);
        if (!scheduleUnitRepository.existsByCourse_IdAndDayOfWeekAndStartTime(
                course.getId(), day, startTime)) {
            scheduleUnitRepository.save(new ScheduleUnit(course, day,
                    startTime, LocalTime.parse(end), room));
        }
    }

    private void ensureExam(Course course, String dateTime, String room, int capacity) {
        LocalDateTime examDateTime = LocalDateTime.parse(dateTime);
        if (!examRepository.existsByCourse_IdAndDateTimeAndRoom(course.getId(), examDateTime, room)) {
            examRepository.save(new Exam(course, examDateTime, room, capacity));
        }
    }

    private void ensureGrade(Student student, Course course, String gradeValue, String academicYear) {
        if (!gradeRepository.existsByStudent_IdAndCourse_IdAndAcademicYear(
                student.getId(), course.getId(), academicYear)) {
            gradeRepository.save(new Grade(student, course, gradeValue, academicYear));
        }
    }
}
