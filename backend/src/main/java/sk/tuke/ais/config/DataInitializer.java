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
import sk.tuke.ais.domain.Submission;
import sk.tuke.ais.modules.audit.AuditLogRepository;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.modules.organization.*;
import sk.tuke.ais.modules.portal.*;
import sk.tuke.ais.modules.study.EnrollmentSheet;
import sk.tuke.ais.modules.study.EnrollmentSheetRepository;
import sk.tuke.ais.modules.theses.Thesis;
import sk.tuke.ais.modules.theses.ThesisRepository;
import sk.tuke.ais.modules.theses.ThesisTopic;
import sk.tuke.ais.modules.theses.ThesisTopicRepository;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.EnrollmentRepository;
import sk.tuke.ais.repository.ExamRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.ScheduleUnitRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.repository.SubmissionRepository;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
    private final ExamRepository examRepository;
    private final GradeRepository gradeRepository;
    private final ScheduleUnitRepository scheduleUnitRepository;
    private final UniversityRepository universityRepository;
    private final FacultyRepository facultyRepository;
    private final DepartmentRepository departmentRepository;
    private final StudyProgramRepository studyProgramRepository;
    private final EnrollmentSheetRepository enrollmentSheetRepository;
    private final ThesisTopicRepository thesisTopicRepository;
    private final ThesisRepository thesisRepository;
    private final DormitoryApplicationRepository dormitoryRepository;
    private final CourseSurveyRepository surveyRepository;
    private final FinanceRecordRepository financeRepository;
    private final AnnouncementRepository announcementRepository;
    private final StudentRequestRepository studentRequestRepository;
    private final SubmissionRepository submissionRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        // 1. Organizačná štruktúra TUKE (všetkých 9 fakúlt ako na hornej lište MAIS)
        University tuke = universityRepository.findFirstByOrderByIdAsc()
                .orElseGet(() -> universityRepository.save(new University("Technická univerzita v Košiciach", "00397610")));

        Faculty fberg = ensureFaculty(tuke, "FBERG", "Fakulta baníctva, ekológie, riadenia a geotechnológií");
        Faculty fmmr = ensureFaculty(tuke, "FMMR", "Fakulta materiálov, metalurgie a recyklácie");
        Faculty sjf = ensureFaculty(tuke, "SjF", "Strojnícka fakulta");
        Faculty fei = ensureFaculty(tuke, "FEI", "Fakulta elektrotechniky a informatiky");
        Faculty svf = ensureFaculty(tuke, "SvF", "Stavebná fakulta");
        Faculty ekf = ensureFaculty(tuke, "EkF", "Ekonomická fakulta");
        Faculty fvt = ensureFaculty(tuke, "FVT", "Fakulta výrobných technológií so sídlom v Prešove");
        Faculty fu = ensureFaculty(tuke, "FU", "Fakulta umení");
        Faculty lf = ensureFaculty(tuke, "LF", "Letecká fakulta");

        ensureDepartment(fei, "KPI", "Katedra počítačov a informatiky", "KATEDRA");
        ensureDepartment(fei, "KEMT", "Katedra elektroniky a multimediálnych telekomunikácií", "KATEDRA");
        ensureDepartment(fei, "KKUI", "Katedra kybernetiky a umelej inteligencie", "KATEDRA");
        ensureDepartment(sjf, "KAI", "Katedra automatizácie a informatiky", "KATEDRA");
        ensureDepartment(ekf, "KFI", "Katedra financií", "KATEDRA");

        ensureStudyProgram(fei, "INFORMATIKA-BC", "Informatika", "Bc.", "DENNA", 3, 180);
        ensureStudyProgram(fei, "INFORMATIKA-ING", "Informatika (Inžinierske)", "Ing.", "DENNA", 2, 120);
        ensureStudyProgram(fei, "KYBERBEZPECNOST-BC", "Kybernetická bezpečnosť", "Bc.", "DENNA", 3, 180);
        ensureStudyProgram(fei, "UI-ING", "Umelá inteligencia", "Ing.", "DENNA", 2, 120);

        // 2. Používatelia (STUDENT, TEACHER, REGISTRAR, ADMIN)
        Student jana = ensureUser("AIS2026001", "Jana", "Uhliarová", "heslo123",
                StudentRole.STUDENT, "jana.uhliarova@student.tuke.sk", null, "INFORMATIKA-ING", 1, "FEI");
        Student janNovak = ensureUser("123456", "Ján", "Novák", "password",
                StudentRole.STUDENT, "jan.novak@student.tuke.sk", "Bc.", "UI-ING", 2, "FEI");
        Student peter = ensureUser("AIS2026002", "Peter", "Novák", "heslo123",
                StudentRole.STUDENT, "peter.novak@student.tuke.sk", null, "KYBERBEZPECNOST-BC", 3, "FEI");
        Student martina = ensureUser("AIS2026014", "Martina", "Kráľová", "heslo123",
                StudentRole.STUDENT, "martina.kralova@student.tuke.sk", "Bc.", "KYBERBEZPECNOST-BC", 2, "FEI");
        Student tomas = ensureUser("AIS2026031", "Tomáš", "Horváth", "heslo123",
                StudentRole.STUDENT, "tomas.horvath@student.tuke.sk", "Bc.", "INFORMATIKA-ING", 2, "FEI");
        Student veronika = ensureUser("AIS2026052", "Veronika", "Tóthová", "heslo123",
                StudentRole.STUDENT, "veronika.tothova@student.tuke.sk", null, "INFORMATIKA-BC", 1, "EkF");
        Student filip = ensureUser("AIS2026079", "Filip", "Baláž", "heslo123",
                StudentRole.STUDENT, "filip.balaz@student.tuke.sk", "Bc.", "UI-ING", 1, "FEI");
        Student teacher = ensureUser("TEACHER", "Peter", "Skúšobný", "teacher123",
                StudentRole.TEACHER, "peter.skusobny@tuke.sk", "doc. Ing., PhD.", "KPI-FEI", 0, "FEI");
        Student registrar = ensureUser("REGISTRAR", "Mária", "Kováčová", "referent123",
                StudentRole.REGISTRAR, "maria.kovacova@tuke.sk", "Mgr.", "STUDIJNE-ODD", 0, "FEI");
        Student ubytovacka = ensureUser("UBYTOVACKA", "Katarína", "Horváthová", "ubyt123",
                StudentRole.UBYTOVACKA, "katarina.horvathova@tuke.sk", "Bc.", "SDAJ-JEDLIKOVA", 0, "FEI");
        Student admin = ensureUser("ADMIN", "AIS", "Administrátor", "admin123",
                StudentRole.ADMIN, "admin@tuke.sk", "Ing.", "UVT-TUKE", 0, "FEI");

        // 3. Katalóg predmetov (vrátane predmetov zo snímky obrazovky MAIS TUKE + LS a Výberové predmety)
        Map<String, Course> courses = new LinkedHashMap<>();
        courses.put("ATIK1", getOrCreateCourse("ATIK1", "Aktuálne trendy v informatike a kyberbezpečnosti 1", 6, 40,
                "Povinné", "Zimný semester", "KPI", "prof. Ing. Liberios Vokorokos, PhD.", 1, "PS", true));
        courses.put("BIAKS", getOrCreateCourse("BIaKS", "Bezpečnosť informačných a komunikačných systémov", 6, 35,
                "Povinné", "Zimný semester", "KEMT", "doc. Ing. Miloš Orgoň, CSc.", 1, "PS", false));
        courses.put("DP_2", getOrCreateCourse("DP_2", "Diplomový projekt 2", 6, 50,
                "Povinné", "Zimný semester", "KPI", "doc. Ing. Peter Skúšobný, PhD.", 2, "PZP", false));
        courses.put("POK-ISI", getOrCreateCourse("Pok-ISI", "Pokročilé inteligentné systémy v informatike", 6, 35,
                "Povinné", "Zimný semester", "KKUI", "prof. Ing. Peter Sinčák, CSc.", 1, "PS", false));
        courses.put("PSI", getOrCreateCourse("PSI", "Pokročilé softvérové inžinierstvo", 6, 40,
                "Povinné", "Zimný semester", "KPI", "prof. Ing. Jaroslav Porubän, PhD.", 1, "PS", true));
        courses.put("TP", getOrCreateCourse("TP", "Tímový projekt", 6, 45,
                "Povinné", "Zimný semester", "KPI", "doc. Ing. Michaela Bačíková, PhD.", 1, "PS", true));
        courses.put("DS", getOrCreateCourse("DS", "Distribuované systémy", 6, 30,
                "Povinne voliteľné", "Zimný semester", "KPI", "doc. Ing. Peter Skúšobný, PhD.", 1, "PS", true));
        courses.put("DI", getOrCreateCourse("DI", "Dátové inžinierstvo", 6, 30,
                "Povinne voliteľné", "Zimný semester", "KKUI", "doc. Ing. Ján Paralič, PhD.", 1, "PS", true));
        courses.put("TT", getOrCreateCourse("TT", "Teória typov", 6, 25,
                "Povinne voliteľné", "Zimný semester", "KPI", "prof. Ing. Valerie Novitzká, PhD.", 1, "PS", true));
        courses.put("AJ-ING", getOrCreateCourse("AJ-ING", "Anglický jazyk pre inžinierske štúdium", 4, 40,
                "Výberové", "Zimný semester", "KPI", "Mgr. Zuzana Kováčová", 1, "KZ", false));
        courses.put("CLOUD", getOrCreateCourse("CLOUD", "Cloudové a kontajnerové infraštruktúry", 5, 35,
                "Výberové", "Zimný semester", "KPI", "Ing. Marek Varga, PhD.", 1, "PS", false));
        courses.put("PRO1", getOrCreateCourse("PRO1", "Programovanie I", 6, 30,
                "Povinné", "Zimný semester", "KPI", "doc. Ing. Peter Skúšobný, PhD.", 1, "PS", true));
        courses.put("PRO2", getOrCreateCourse("PRO2", "Programovanie II", 6, 30,
                "Povinné", "Letný semester", "KPI", "doc. Ing. Peter Skúšobný, PhD.", 1, "PS", true));
        courses.put("DBS", getOrCreateCourse("DBS", "Databázové systémy", 6, 24,
                "Povinné", "Letný semester", "KPI", "doc. Ing. Peter Skúšobný, PhD.", 1, "PS", true));
        courses.put("KRYPTO", getOrCreateCourse("KRYPTO", "Aplikovaná kryptografia a blockchain", 6, 30,
                "Povinne voliteľné", "Letný semester", "KEMT", "doc. Ing. Miloš Orgoň, CSc.", 1, "PS", true));
        courses.put("WEB1", getOrCreateCourse("WEB1", "Webové technológie a mikroslužby", 5, 30,
                "Výberové", "Letný semester", "KPI", "Ing. Marek Varga, PhD.", 2, "KZ", false));

        courseRepository.saveAll(courses.values());

        // 4. Zápisy a hodnotenia
        ensureEnrollment(jana, courses.get("ATIK1"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(jana, courses.get("PSI"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(jana, courses.get("TP"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(jana, courses.get("DI"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(jana, courses.get("AJ-ING"), EnrollmentStatus.ENROLLED);

        ensureEnrollment(janNovak, courses.get("ATIK1"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(janNovak, courses.get("PSI"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(janNovak, courses.get("TP"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(janNovak, courses.get("DI"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(janNovak, courses.get("AJ-ING"), EnrollmentStatus.ENROLLED);

        ensureEnrollment(peter, courses.get("DBS"), EnrollmentStatus.ENROLLED);
        ensureEnrollment(peter, courses.get("DS"), EnrollmentStatus.ENROLLED);

        ensureGrade(jana, courses.get("PRO1"), 95, "2025/2026");
        ensureGrade(jana, courses.get("DBS"), 88, "2025/2026");
        ensureGrade(jana, courses.get("WEB1"), 78, "2025/2026");
        ensureGrade(janNovak, courses.get("PRO1"), 92, "2025/2026");
        ensureGrade(janNovak, courses.get("DBS"), 85, "2025/2026");
        ensureGrade(peter, courses.get("DBS"), 75, "2025/2026");
        ensureGrade(peter, courses.get("PRO1"), 82, "2025/2026");
        ensureGrade(martina, courses.get("BIAKS"), 91, "2025/2026");
        ensureGrade(tomas, courses.get("DS"), 84, "2025/2026");
        ensureGrade(veronika, courses.get("PRO1"), 76, "2025/2026");
        ensureGrade(filip, courses.get("POK-ISI"), 93, "2025/2026");

        // 5. Rozvrhové jednotky pre všetky predmety
        ensureSchedule(courses.get("ATIK1"), DayOfWeek.MONDAY, "08:00", "09:30", "PK6 - Aula");
        ensureSchedule(courses.get("PSI"), DayOfWeek.MONDAY, "10:00", "11:30", "B32 (KPI)");
        ensureSchedule(courses.get("POK-ISI"), DayOfWeek.MONDAY, "13:30", "15:00", "V4 - KKUI");
        ensureSchedule(courses.get("TP"), DayOfWeek.TUESDAY, "09:10", "11:30", "L9 - Lab");
        ensureSchedule(courses.get("DBS"), DayOfWeek.TUESDAY, "13:30", "15:00", "PK6 - S1");
        ensureSchedule(courses.get("PRO1"), DayOfWeek.WEDNESDAY, "08:00", "09:30", "B32");
        ensureSchedule(courses.get("DI"), DayOfWeek.WEDNESDAY, "10:00", "11:30", "V4 - KKUI");
        ensureSchedule(courses.get("CLOUD"), DayOfWeek.WEDNESDAY, "13:30", "15:00", "L9 - CloudLab");
        ensureSchedule(courses.get("DS"), DayOfWeek.THURSDAY, "09:00", "10:30", "B312");
        ensureSchedule(courses.get("BIAKS"), DayOfWeek.THURSDAY, "13:00", "14:30", "B302");
        ensureSchedule(courses.get("KRYPTO"), DayOfWeek.THURSDAY, "15:10", "16:40", "B302");
        ensureSchedule(courses.get("TT"), DayOfWeek.FRIDAY, "09:00", "10:30", "PK5");
        ensureSchedule(courses.get("AJ-ING"), DayOfWeek.FRIDAY, "11:00", "12:30", "KJ - M104");
        ensureSchedule(courses.get("DP_2"), DayOfWeek.FRIDAY, "13:00", "14:30", "KPI - Konzultácie");
        ensureSchedule(courses.get("PRO2"), DayOfWeek.TUESDAY, "08:00", "09:30", "B32");
        ensureSchedule(courses.get("WEB1"), DayOfWeek.THURSDAY, "10:45", "12:15", "PK6 - PC2");

        // 6. Skúškové termíny
        ensureExam(courses.get("ATIK1"), "2027-01-12T09:00", "Aula Maxima", 40);
        ensureExam(courses.get("PSI"), "2027-01-15T09:30", "B32", 35);
        ensureExam(courses.get("TP"), "2027-01-19T10:00", "L9", 45);
        ensureExam(courses.get("DI"), "2027-01-22T09:00", "V4", 30);
        ensureExam(courses.get("DBS"), "2027-01-25T13:00", "PK6", 24);

        // 7. Zápisové listy
        enrollmentSheetRepository.findByStudent_IdAndAcademicYear(jana.getId(), "2026/2027")
                .orElseGet(() -> enrollmentSheetRepository.save(new EnrollmentSheet(jana, "2026/2027", 1)));
        enrollmentSheetRepository.findByStudent_IdAndAcademicYear(janNovak.getId(), "2026/2027")
                .orElseGet(() -> enrollmentSheetRepository.save(new EnrollmentSheet(janNovak, "2026/2027", 2)));
        enrollmentSheetRepository.findByStudent_IdAndAcademicYear(peter.getId(), "2026/2027")
                .orElseGet(() -> {
                    EnrollmentSheet sheet = new EnrollmentSheet(peter, "2026/2027", 3);
                    sheet.submit();
                    return enrollmentSheetRepository.save(sheet);
                });

        // 8. Záverečné práce (ThesisTopic & Thesis)
        if (thesisTopicRepository.count() == 0) {
            ThesisTopic t1 = thesisTopicRepository.save(new ThesisTopic(
                    "Architektúra modulárneho Akademického informačného systému v prostredí Spring Boot a React",
                    "Modular Academic Information System Architecture with Spring Boot and React",
                    "Návrh a implementácia moderného informačného systému MAIS pre správu štúdia, zápisových listov, skúšok a záverečných prác s dôrazom na transakčnú integritu a WCAG 2.2 AA prístupnosť.",
                    "DP", "INFORMATIKA-ING", "KPI", teacher, "ZVEREJNENA"
            ));
            ThesisTopic t2 = thesisTopicRepository.save(new ThesisTopic(
                    "Detekcia anomálií v sieťovej prevádzke pomocou hlbokého učenia",
                    "Network Traffic Anomaly Detection Using Deep Learning",
                    "Analýza metód strojového učenia pre identifikáciu pokročilých kybernetických hrozieb v reálnom čase a vyhodnotenie na datasete TUKE-SOC.",
                    "BP", "KYBERBEZPECNOST-BC", "KEMT", teacher, "PRIDELENA"
            ));
            thesisTopicRepository.save(new ThesisTopic(
                    "Optimalizácia distribuovaných databázových transakcií pri špičkových zápisoch študentov",
                    "Optimizing Distributed Database Transactions During Peak Student Enrollments",
                    "Porovnanie pesimistického a optimistického zamykania v PostgreSQL 16 spolu s idempotentnými kľúčmi a záťažovým testovaním v k6.",
                    "DP", "INFORMATIKA-ING", "KPI", teacher, "ZVEREJNENA"
            ));

            Thesis peterThesis = new Thesis(t2, peter, teacher, "PRIPRAVENA_NA_OBHAJOBU");
            peterThesis.setFileName("BP_Peter_Novak_2027.pdf");
            peterThesis.setAbstractSk("Práca sa zaoberá návrhom a experimentálnym overením neurónovej siete pre detekciu sieťových anomálií.");
            peterThesis.setKeywords("kybernetická bezpečnosť, hlboké učenie, IDS, anomálie");
            peterThesis.setSubmittedAt(Instant.now());
            peterThesis.setCrzpExternalId("CRZP-TUKE-2027-10482");
            peterThesis.setPlagiarismScore(new BigDecimal("6.40"));
            peterThesis.setSupervisorReview("Študent pracoval samostatne a splnil všetky ciele zadania na vysokej inžinierskej úrovni.");
            peterThesis.setSupervisorGrade("A");
            peterThesis.setOpponentReview("Práca prináša kvalitné experimentálne vyhodnotenie, odporúčam k obhajobe.");
            peterThesis.setOpponentGrade("B");
            peterThesis.setDefenseDate(LocalDateTime.of(2027, 5, 28, 10, 0));
            peterThesis.setDefenseRoom("Aula KPI (B32)");
            thesisRepository.save(peterThesis);
        }

        // Doplnenie multi-fakultných tém záverečných prác naprieč fakultami TUKE (aj pre existujúce DB volumes)
        if (thesisTopicRepository.count() < 10) {
            seedExtraTopic("Autonómne riadenie kolaboratívneho priemyselného robota s využitím ROS 2 a strojového videnia",
                    "Autonomous Control of a Collaborative Industrial Robot Using ROS 2 and Computer Vision",
                    "Návrh kinematického modelu, kalibrácia hĺbkovej kamery Intel RealSense a implementácia bezpečného plánovania trajektórie na pracovisku Smart Industry.",
                    "DP", "AUTOMATIZACIA-ING", "KAI", "SjF", "2026/2027", "ROS 2, Python, OpenCV, C++, Gazebo", teacher);

            seedExtraTopic("Prediktívna analýza kreditného rizika a detekcia finančných podvodov pomocou súborových modelov ML",
                    "Predictive Credit Risk Analytics and Financial Fraud Detection Using Ensemble ML Models",
                    "Porovnanie algoritmov XGBoost, LightGBM a vysvetliteľnej AI (SHAP) na anonymizovaných bankových transakciách v európskom priestore SEPA.",
                    "DP", "FINANCIE-ING", "KFI", "EkF", "2026/2027", "Python, XGBoost, SHAP, PostgreSQL, R", teacher);

            seedExtraTopic("Digitálne dvojča železobetónovej mostnej konštrukcie v prostredí BIM a senzorovej siete IoT",
                    "Digital Twin of a Reinforced Concrete Bridge Structure Using BIM and IoT Sensor Networks",
                    "Integrácia tenzometrických a akcelerometrických meraní zaťaženia mosta do parametrického 3D BIM modelu pre včasnú diagnostiku trhlín.",
                    "DP", "INZINIERSKE-STAVBY", "KIS", "SvF", "2026/2027", "Autodesk Revit, IFC, MQTT, Grafana, Python", teacher);

            seedExtraTopic("Optimalizácia vetrania a monitorovania metánu v hlbinných baniach pomocou bezdrôtových senzorov",
                    "Mine Ventilation Optimization and Methane Monitoring Using Wireless Sensor Networks",
                    "Simulácia prúdenia vzduchu v banských dielach a návrh nízkoenergetickej LoRaWAN telemetrie pre zvýšenie bezpečnosti banskej prevádzky.",
                    "BP", "GEOTECHNOLOGIE-BC", "KGT", "FBERG", "2026/2027", "LoRaWAN, Ansys Fluent, C, GIS", teacher);

            seedExtraTopic("Návrh algoritmov pre presné automatické pristátie bezpilotného lietadla (UAV) za zhoršenej viditeľnosti",
                    "Precision Automatic Landing Algorithms for Unmanned Aerial Vehicles in Low-Visibility Conditions",
                    "Fúzia dát z RTK-GNSS, inerciálnej jednotky IMU a infračervených značiek s overením v letovom simulátore X-Plane / PX4.",
                    "DP", "LETECKA-DOPRAVA", "KLD", "LF", "2026/2027", "PX4 Autopilot, MATLAB/Simulink, C++, MAVLink", teacher);

            seedExtraTopic("Interaktívny generatívny vizuálny dizajn pre verejný priestor univerzitného kampusu TUKE",
                    "Interactive Generative Visual Design for the TUKE University Campus Public Space",
                    "Konceptuálny a multimediálny návrh svetelnej fasádnej inštalácie reagujúcej v reálnom čase na pohyb chodcov a environmentálne dáta.",
                    "BP", "DIZAJN-BC", "KD", "FU", "2026/2027", "TouchDesigner, Blender, GLSL Shaders, Arduino", teacher);

            seedExtraTopic(" Nízkouhlíková recyklácia lítiovo-iónových batérií z elektromobilov hydrometalurgickou cestou",
                    "Low-Carbon Hydrometallurgical Recycling of End-of-Life EV Lithium-Ion Batteries",
                    "Experimentálne overenie selektívneho lúhovania kobaltu, niklu a lítia z čiernej hmoty s minimalizáciou environmentálnej záťaže.",
                    "DP", "MATERIALOVE-INZ", "KMI", "FMMR", "2025/2026", "Hydrometalurgia, SEM-EDX, AAS analýza", teacher);

            seedExtraTopic("Návrh aditívnej výroby topologicky optimalizovaných titánových dielov metódou DMLS",
                    "Additive Manufacturing Design of Topologically Optimized Titanium Components via DMLS",
                    "Topologická optimalizácia a analýza zvyškových napätí pri 3D tlači kovových súčiastok pre letecký a medicínsky priemysel v Prešove.",
                    "BP", "VYROBNE-TECH-BC", "KVT", "FVT", "2025/2026", "SolidWorks, Ansys, DMLS 3D tlač, Ti6Al4V", teacher);

            seedExtraTopic("Post-kvantová kryptografia (ML-KEM / Kyber a Dilithium) v autentifikačných protokoloch TLS 1.3",
                    "Post-Quantum Cryptography (ML-KEM / Kyber and Dilithium) in TLS 1.3 Authentication Protocols",
                    "Implementácia a výkonnostné porovnanie štandardov NIST PQC v mikroslužbovom prostredí oproti klasickej eliptickej kryptografii ECDHE.",
                    "DizP", "INFORMATIKA-PHD", "KKUI", "FEI", "2026/2027", "OpenSSL 3, Rust, Go, NIST PQC, Wireshark", teacher);
        }

        // 9. Ubytovanie — demo žiadosti viazané na reálnych používateľov v DB (idempotentne: len ak študent žiadnu nemá)
        ensureDormApplication(jana, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2 (SDJ9, Blok B, izba č. 412, 4p.)", 165, 385, "96.00", "UBYTOVANY", "B/412");
        ensureDormApplication(peter, "ŠD Boženy Nemcovej 1 (SDBN)", "2-lôžková izba s balkónom", 95, 295, "102.00", "PODANA", null);
        demoResident(ensureDormApplication(martina, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2 (SDJ9, Blok B, izba č. 412, 4p.)", 210, 342, "96.00", "UBYTOVANY", "B/412"),
                "STUD_RADA", "CLEAN", "0", null);
        Student lukas = ensureUser("AIS2026101", "Lukáš", "Hudák", "heslo123",
                StudentRole.STUDENT, "lukas.hudak@student.tuke.sk", null, "INFORMATIKA-BC", 2, "FEI");
        Student simona = ensureUser("AIS2026102", "Simona", "Vargová", "heslo123",
                StudentRole.STUDENT, "simona.vargova@student.tuke.sk", null, "KYBERBEZPECNOST-BC", 1, "FEI");
        Student david = ensureUser("AIS2026103", "Dávid", "Kollár", "heslo123",
                StudentRole.STUDENT, "david.kollar@student.tuke.sk", null, "AUTOMATIZACIA-BC", 3, "SjF");
        Student natalia = ensureUser("AIS2026104", "Natália", "Mihalíková", "heslo123",
                StudentRole.STUDENT, "natalia.mihalikova@student.tuke.sk", null, "FINANCIE-BC", 1, "EkF");
        Student matus = ensureUser("AIS2026105", "Matúš", "Šimko", "heslo123",
                StudentRole.STUDENT, "matus.simko@student.tuke.sk", "Bc.", "UI-ING", 1, "FEI");
        Student kristina = ensureUser("AIS2026106", "Kristína", "Baranová", "heslo123",
                StudentRole.STUDENT, "kristina.baranova@student.tuke.sk", null, "GEOTECHNOLOGIE-BC", 2, "FBERG");
        Student adam = ensureUser("AIS2026107", "Adam", "Polák", "heslo123",
                StudentRole.STUDENT, "adam.polak@student.tuke.sk", "Bc.", "INFORMATIKA-ING", 2, "FEI");
        demoResident(ensureDormApplication(lukas, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2 (SDJ9, Blok A, izba č. 605, 6p.)", 320, 291, "96.00", "UBYTOVANY", "A/605"),
                "STUD_POLICIA", "CLEAN", "0", null);
        ensureDormApplication(simona, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2 (SDJ9, Blok A, izba č. 605, 6p.)", 180, 248, "96.00", "PRIDELENE", "A/605");
        demoResident(ensureDormApplication(david, "ŠD Jedlíkova 5 (SDJ5)", "Bunka 2+2 (SDJ5, Blok C, izba č. 301, 3p.)", 260, 233, "88.50", "UBYTOVANY", "C/301"),
                "PC_KLUB", "PRIPOMENUTIE", "20.00", "Porušenie nočného kľudu po 22:00 (zápis Študentskej polície ŠD)");
        ensureDormApplication(natalia, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2 (SDJ9, Blok D, izba č. 208, 2p.)", 145, 196, "96.00", "PODANA", "D/208");
        ensureDormApplication(matus, "ŠD Jedlíkova 13 (SDJ13)", "Bunka 2+2 (SDJ13, Blok B, izba č. 514, 5p.)", 390, 312, "92.00", "SPRACOVANA", "B/514");
        ensureDormApplication(kristina, "ŠD Boženy Nemcovej 1 (SDBN)", "2-lôžková izba s balkónom", 40, 118, "102.00", "ZAMIETNUTE", null);
        ensureDormApplication(adam, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2 (SDJ9, Blok C, izba č. 309, 3p.)", 230, 276, "96.00", "PRIDELENE", "C/309");
        // staršie záznamy "Blok B · Izba 412" → jednotný formát "B/412"
        dormitoryRepository.findAll().forEach(app -> {
            String normalized = sk.tuke.ais.modules.portal.MaisPortalService.normalizeRoom(app.getAssignedRoom());
            if (normalized != null && !normalized.equals(app.getAssignedRoom())) {
                app.setAssignedRoom(normalized);
                dormitoryRepository.save(app);
            }
        });

        // 10. Financie, Štipendiá a E-schránka
        if (financeRepository.count() == 0) {
            financeRepository.save(new FinanceRecord(
                    jana, "POPLATOK", "Predĺženie platnosti ISIC známky (09/2026 – 09/2027)",
                    "Poplatok za prolongačnú známku ISIC/NOE pre študenta denného štúdia FEI TUKE.",
                    new BigDecimal("13.00"), "202600101", LocalDate.of(2026, 10, 15),
                    "UHRADENE", "ROZH-FEI-2026/0841"
            ));
            financeRepository.save(new FinanceRecord(
                    jana, "POPLATOK", "Ubytovanie ŠD Jedlíkova 9 – November 2026",
                    "Mesačný predpis za ubytovanie v Študentskom domove Jedlíkova 9, izba B-412.",
                    new BigDecimal("96.00"), "202600111", LocalDate.of(2026, 11, 20),
                    "NEUHRADENE", "FAKT-SDJ9-2026/1192"
            ));
            financeRepository.save(new FinanceRecord(
                    jana, "STIPENDIUM", "Motivačné odborové štipendium (STEM – Informatika)",
                    "Rozhodnutie dekana FEI o priznaní motivačného štipendia za vynikajúce plnenie študijných povinností (VŠP 1,18).",
                    new BigDecimal("650.00"), "992026001", LocalDate.of(2026, 11, 25),
                    "VYPLATENE", "DEC-DEKAN-FEI-2026/412"
            ));
            financeRepository.save(new FinanceRecord(
                    jana, "ROZHODNUTIE", "Potvrdenie o akceptácii zápisového listu na ZS 2026/2027",
                    "Elektronické úradné rozhodnutie doručené do E-schránky študenta v súlade so Študijným poriadkom TUKE.",
                    BigDecimal.ZERO, "202600100", LocalDate.of(2026, 9, 21),
                    "DORUCENE", "ESCHRANKA-TUKE-2026-9910"
            ));
        }

        // 11. Študentská anketa
        if (surveyRepository.count() == 0) {
            surveyRepository.save(new CourseSurvey(
                    jana, courses.get("PRO1"), "2026/2027", 5, 5, 3,
                    "Výborný praktický výklad a kvalitne pripravené zadania v jazyku C/Java.", true
            ));
        }

        // 12. Oznamy univerzity a fakulty FEI (Úvod MAIS)
        if (announcementRepository.count() == 0) {
            announcementRepository.save(new Announcement(
                    "FEI", "ŠTÚDIUM",
                    "Otvorenie predzápisu a zápisu predmetov na ak. rok 2026/2027 (ZS / LS)",
                    "Študijné oddelenie FEI TUKE oznamuje študentom 1. a 2. stupňa štúdia, že kontrola zvolených predmetov (P, PV, V) v MAIS prebieha elektronicky. Nezabudnite potvrdiť svoj zápisový list.",
                    "Študijné oddelenie FEI TUKE", true
            ));
            announcementRepository.save(new Announcement(
                    "TUKE", "UBYTOVANIE",
                    "Harmonogram ubytovania a úhrady kaucie v ŠD Jedlíkova 5, 9, 13",
                    "Ubytované študentky a študenti sú povinní uhrádzať mesačné predpisy za ŠD bezhotovostne pod prideleným variabilným symbolom najneskôr do 20. dňa v mesiaci.",
                    "Správa účelových zariadení TUKE", false
            ));
            announcementRepository.save(new Announcement(
                    "FEI", "ZÁVEREČNÉ PRÁCE",
                    "Termín odovzdania diplomových a bakalárskych prác do CRZP",
                    "Pripomíname končiacim ročníkom povinnosť nahrať finálnu PDF verziu práce s textovou vrstvou na kontrolu originality CRZP pred uzavretím harmonogramu štátnych skúšok.",
                    "Katedra počítačov a informatiky (KPI FEI)", true
            ));
        }

        // 13. Odovzdané semestrálne zadania (Submissions) & Elektronické žiadosti na študijné oddelenie
        if (submissionRepository.count() == 0) {
            byte[] content1 = ("MAIS TUKE - Semestrálne zadanie č. 1 (ATIK1)\n"
                    + "Autor: Jana Uhliarová (AIS2026001)\n"
                    + "Téma: Návrh mikroslužbovej architektúry a REST API v Spring Boot 3.\n").getBytes(StandardCharsets.UTF_8);
            Submission sub1 = new Submission(jana, courses.get("ATIK1"),
                    "Zadanie1_Architektura_Uhliarova.txt", "text/plain", content1);
            sub1.setAssignmentTitle("Zadanie č. 1 — Návrh architektúry a REST API");
            sub1.setStudentNote("Odovzdávam kompletnú dokumentáciu endpointov a ER diagram databázy.");
            sub1.setAwardedPoints(19);
            sub1.setTeacherFeedback("Výborné spracovanie doménového modelu a čistá štruktúra REST vrstvy (19/20 b.).");
            submissionRepository.save(sub1);

            byte[] content2 = ("-- Semestrálny projekt DBS (Peter Novák, AIS2026002)\n"
                    + "SELECT s.personal_number, COUNT(e.id) FROM students s JOIN enrollments e ON s.id = e.student_id GROUP BY s.personal_number;\n")
                    .getBytes(StandardCharsets.UTF_8);
            Submission sub2 = new Submission(peter, courses.get("DBS"),
                    "Projekt_SQL_Optimalizacia_Novak.sql", "text/plain", content2);
            sub2.setAssignmentTitle("Zadanie č. 2 — Optimalizácia SQL dopytov a indexov");
            sub2.setStudentNote("Priložené SQL skripty vrátane EXPLAIN ANALYZE meraní.");
            submissionRepository.save(sub2);
        }

        if (studentRequestRepository.count() == 0) {
            studentRequestRepository.save(new StudentRequest(
                    jana,
                    "Individuálny študijný plán (IŠP)",
                    "Žiadosť o povolenie individuálneho študijného plánu v ZS 2026/2027",
                    "Žiadam o povolenie IŠP z dôvodu súbežnej odbornej praxe vo výskumnom projekte KPI FEI TUKE. So všetkými vyučujúcimi som dohodnutá na individuálnom plnení zadaní.",
                    "2026/2027"
            ));

            StudentRequest approvedReq = new StudentRequest(
                    peter,
                    "Sociálne štipendium",
                    "Žiadosť o priznanie sociálneho štipendia na ak. rok 2026/2027",
                    "Predkladám potvrdenia o príjme spoločne posudzovaných osôb na účely výpočtu nároku na sociálne štipendium.",
                    "2026/2027"
            );
            approvedReq.setStatus("SCHVALENA");
            approvedReq.setDecidedBy("Mgr. Mária Kováčová (Študijné odd. FEI)");
            approvedReq.setDecisionCode("ROZH-ŠO-2026/401");
            approvedReq.setRegistrarComment("Nárok overený podľa zákona č. 131/2002 Z. z., štipendium priznané.");
            approvedReq.setDecidedAt(Instant.now());
            studentRequestRepository.save(approvedReq);
        }

        // Doplnenie predpisu poplatku aj pre ostatných študentov (ak ešte nemajú záznam vo financie)
        if (financeRepository.findAllByStudent_IdOrderByDueDateDesc(janNovak.getId()).isEmpty()) {
            financeRepository.save(new FinanceRecord(
                    janNovak, "POPLATOK", "Ubytovanie ŠD Jedlíkova 9 – December 2026",
                    "Mesačný predpis za ubytovanie v Študentskom domove Jedlíkova 9 (platba cez PAY by square / TatraPay).",
                    new BigDecimal("96.00"), "202600212", LocalDate.of(2026, 12, 15),
                    "NEUHRADENE", "FAKT-SDJ9-2026/1280"
            ));
        }
        if (financeRepository.findAllByStudent_IdOrderByDueDateDesc(peter.getId()).isEmpty()) {
            financeRepository.save(new FinanceRecord(
                    peter, "POPLATOK", "Prolongačná známka ISIC / NOE (2026/2027)",
                    "Poplatok za predĺženie platnosti preukazu študenta denného štúdia FEI TUKE.",
                    new BigDecimal("13.00"), "202600305", LocalDate.of(2026, 11, 30),
                    "NEUHRADENE", "FAKT-FEI-2026/0911"
            ));
        }

        // 14. Audit Log
        if (auditLogRepository.count() == 0) {
            auditLogService.record("SYSTEM", "SYSTEM", "INIT_SCHEMA", "University", "TUKE",
                    "Inicializovaná organizačná štruktúra TUKE (9 fakúlt) a MAIS portálové moduly.", null);
            auditLogService.record("AIS2026001", "STUDENT", "ENROLL_COURSES", "EnrollmentSheet", "1",
                    "Zapísané predmety ATIK1, PSI, TP, DI (24/24 akceptovaných kreditov na ZS 2026/2027).", null);
        }

        log.info("MAIS TUKE DataInitializer: kompletné dáta úspešne inicializované.");
    }

    private Faculty ensureFaculty(University university, String code, String name) {
        return facultyRepository.findByCode(code)
                .orElseGet(() -> facultyRepository.save(new Faculty(university, code, name)));
    }

    private DormitoryApplication ensureDormApplication(Student student, String dormitoryName, String roomType, int distanceKm,
                                                       int points, String price, String status, String room) {
        if (dormitoryRepository.findAllByStudent_IdOrderByCreatedAtDesc(student.getId()).isEmpty()) {
            return dormitoryRepository.save(new DormitoryApplication(student, "2026/2027", dormitoryName, roomType,
                    distanceKm, points, new BigDecimal(price), status, room));
        }
        return null;
    }

    /** Demo evidencia ŠD (funkcia, napomenutie, pokuta) — nastaví sa len pri prvom vytvorení žiadosti. */
    private void demoResident(DormitoryApplication app, String orgRole, String disciplinary, String fineEur, String fineReason) {
        if (app == null) return;
        app.setOrgRole(orgRole);
        app.setDisciplinaryStatus(disciplinary);
        app.setFineEur(new BigDecimal(fineEur));
        app.setFineReason(fineReason);
        dormitoryRepository.save(app);
    }

    private Student ensureUser(String personalNumber, String firstName, String lastName, String rawPassword,
                               StudentRole role, String email, String titles, String programCode, int year, String facultyCode) {
        Student user = studentRepository.findByPersonalNumber(personalNumber)
                .orElseGet(() -> new Student(personalNumber, firstName, lastName, passwordEncoder.encode(rawPassword)));
        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            user.setPassword(passwordEncoder.encode(rawPassword));
        }
        user.setRole(role);
        user.setEmail(email);
        user.setTitles(titles);
        user.setStudyProgramCode(programCode);
        user.setStudyYear(year);
        user.setFacultyCode(facultyCode);
        return studentRepository.save(user);
    }

    private void ensureDepartment(Faculty faculty, String code, String name, String type) {
        if (departmentRepository.findByCode(code).isEmpty()) {
            departmentRepository.save(new Department(faculty, code, name, type));
        }
    }

    private void ensureStudyProgram(Faculty faculty, String code, String name, String degree,
                                    String studyForm, int years, int credits) {
        if (studyProgramRepository.findByCode(code).isEmpty()) {
            studyProgramRepository.save(new StudyProgram(faculty, code, name, degree, studyForm, years, credits));
        }
    }

    private Course getOrCreateCourse(String code, String name, int credits, int capacity,
                                     String type, String semester, String deptCode, String teacherName,
                                     int recYear, String completionType, boolean profileCourse) {
        Course course = courseRepository.findByCode(code)
                .orElseGet(() -> new Course(code, name, credits, capacity));
        course.setName(name);
        course.setCredits(credits);
        course.setCapacity(capacity);
        course.setType(type);
        course.setSemester(semester);
        course.setDepartmentCode(deptCode);
        course.setTeacherName(teacherName);
        course.setRecommendedYear(recYear);
        course.setCompletionType(completionType);
        course.setProfileCourse(profileCourse);
        course.setFacultyCode("FEI");
        course.setMidtermMaxPoints(40);
        course.setFinalExamMaxPoints(60);
        return courseRepository.save(course);
    }

    private void ensureEnrollment(Student student, Course course, EnrollmentStatus targetStatus) {
        if (enrollmentRepository.findFirstByStudentIdAndCourseIdAndStatusIn(
                student.getId(), course.getId(),
                EnumSet.of(EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED)).isEmpty()) {
            Enrollment e = Enrollment.enroll(student, course);
            if (targetStatus == EnrollmentStatus.COMPLETED) {
                e.complete();
            }
            enrollmentRepository.save(e);
        }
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

    private void ensureGrade(Student student, Course course, Integer percentage, String academicYear) {
        if (!gradeRepository.existsByStudent_IdAndCourse_IdAndAcademicYear(
                student.getId(), course.getId(), academicYear)) {
            gradeRepository.save(new Grade(student, course, percentage, academicYear));
        }
    }

    private void seedExtraTopic(String titleSk, String titleEn, String description, String type,
                                String programCode, String deptCode, String facultyCode,
                                String acadYear, String technologies, Student supervisor) {
        ThesisTopic topic = new ThesisTopic(titleSk.trim(), titleEn, description, type, programCode, deptCode, supervisor, "ZVEREJNENA");
        topic.setFacultyCode(facultyCode);
        topic.setAcademicYear(acadYear);
        topic.setTechnologies(technologies);
        thesisTopicRepository.save(topic);
    }
}
