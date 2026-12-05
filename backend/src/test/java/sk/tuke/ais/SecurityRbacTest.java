package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.TestPropertySource;
import sk.tuke.ais.api.CourseController;
import sk.tuke.ais.api.GradeController;
import sk.tuke.ais.api.GradeResponse;
import sk.tuke.ais.config.SecurityConfig;
import sk.tuke.ais.modules.study.EnrollmentSheetResponse;
import sk.tuke.ais.modules.study.StudyAgendaController;
import sk.tuke.ais.modules.study.StudyAgendaService;
import sk.tuke.ais.modules.portal.MaisPortalController;
import sk.tuke.ais.modules.portal.MaisPortalService;
import sk.tuke.ais.security.AisAuthorizationService;
import sk.tuke.ais.security.JwtService;
import sk.tuke.ais.service.CourseService;
import sk.tuke.ais.service.GradeService;
import sk.tuke.ais.service.PdfExportService;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {CourseController.class, GradeController.class, StudyAgendaController.class, MaisPortalController.class})
@Import({SecurityConfig.class, JwtService.class, AisAuthorizationService.class})
@TestPropertySource(properties = "ais.security.jwt-secret=test-secret-for-security-rbac-tests")
class SecurityRbacTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockBean
    private CourseService courseService;

    @MockBean
    private GradeService gradeService;

    @MockBean
    private PdfExportService pdfExportService;

    @MockBean
    private StudyAgendaService studyAgendaService;

    @MockBean
    private MaisPortalService maisPortalService;

    @Test
    void protectedEndpoint_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/courses"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/portal/finance"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/portal/surveys"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void student_canOnlyReadOwnSurveyResponses() throws Exception {
        String studentToken = jwtService.generateToken(1L, "AIS2026001", "STUDENT");
        when(maisPortalService.getSurveys(1L)).thenReturn(List.of());

        mockMvc.perform(get("/api/portal/surveys")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/portal/surveys?studentId=2")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void student_cannotGradeOrCreateCourse_returns403() throws Exception {
        String studentToken = jwtService.generateToken(1L, "AIS2026001", "STUDENT");

        mockMvc.perform(post("/api/grades")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":1,\"zapocetPoints\":35,\"skuskaPoints\":50,\"academicYear\":\"2026/2027\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"TEST1\",\"name\":\"Test Course\",\"type\":\"Povinné\",\"semester\":\"Zimný semester\",\"credits\":5,\"capacity\":30,\"midtermMaxPoints\":40,\"finalExamMaxPoints\":60}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void student_cannotReadOtherStudentsGrades_idorBlockedWith403() throws Exception {
        String studentOneToken = jwtService.generateToken(1L, "AIS2026001", "STUDENT");

        when(gradeService.getStudentGrades(1L)).thenReturn(List.of());

        mockMvc.perform(get("/api/grades/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentOneToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/grades/2")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentOneToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void teacher_canGrantGrade_returns200() throws Exception {
        String teacherToken = jwtService.generateToken(8L, "TEACHER", "TEACHER");
        when(gradeService.grantGrade(any())).thenReturn(
                new GradeResponse(10L, 1L, "ATIK1", "Aktuálne trendy", 6, 87, "B", "2026/2027", 35, 52, false));

        mockMvc.perform(post("/api/grades")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":1,\"zapocetPoints\":35,\"skuskaPoints\":52,\"academicYear\":\"2026/2027\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.gradeValue").value("B"));
    }

    @Test
    void student_cannotApproveEnrollmentSheet_butRegistrarCan() throws Exception {
        String studentToken = jwtService.generateToken(1L, "AIS2026001", "STUDENT");
        String registrarToken = jwtService.generateToken(9L, "REGISTRAR", "REGISTRAR");

        EnrollmentSheetResponse approved = new EnrollmentSheetResponse(
                1L, 1L, "Jana Uhliarová", "AIS2026001", "INFORMATIKA-ING", "FEI",
                "2026/2027", 1, "SCHVALENY", 24, 18, 1.35, "OK", "Mgr. Kováčová",
                Instant.now(), Instant.now(), List.of());
        when(studyAgendaService.decideSheet(1L, "APPROVE", "OK", "Mgr. Kováčová")).thenReturn(approved);

        mockMvc.perform(post("/api/enrollment-sheets/1/decision")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"APPROVE\",\"comment\":\"OK\",\"actorName\":\"Hacker\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/enrollment-sheets/1/decision")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + registrarToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"APPROVE\",\"comment\":\"OK\",\"actorName\":\"Mgr. Kováčová\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SCHVALENY"));
    }

    @Test
    void onlyUbytovackaOrAdmin_canDecideDormitory_registrarAndTeacherCannot() throws Exception {
        String body = "{\"status\":\"PRIDELENE\",\"assignedRoom\":\"A/605\"}";
        for (String role : List.of("REGISTRAR", "TEACHER", "STUDENT")) {
            String token = jwtService.generateToken(9L, role, role);
            mockMvc.perform(post("/api/portal/dormitories/1/decision")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isForbidden());
        }
        String ubytovackaToken = jwtService.generateToken(11L, "UBYTOVACKA", "UBYTOVACKA");
        mockMvc.perform(post("/api/portal/dormitories/1/decision")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ubytovackaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk());
    }

    @Test
    void registrar_cannotReadForeignDormitoryApplications() throws Exception {
        String registrarToken = jwtService.generateToken(9L, "REGISTRAR", "REGISTRAR");
        mockMvc.perform(get("/api/portal/dormitories").param("studentId", "1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + registrarToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void profile_withInvalidPhoneOrIban_returns400() throws Exception {
        String studentToken = jwtService.generateToken(1L, "AIS2026001", "STUDENT");
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/portal/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"volaj mi\",\"email\":\"a@b.sk\",\"iban\":\"SK8975000000004012345678\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/portal/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+421 905 123 456\",\"email\":\"a@b.sk\",\"iban\":\"SK12 nejaky text\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/portal/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+421 905 123 456\",\"email\":\"a@b.sk\",\"iban\":\"SK8975000000004012345678\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void ubytovacka_canChangeFinesAndWarnings_studentTeacherRegistrarGet403() throws Exception {
        String body = "{\"addFineEur\":20,\"fineReason\":\"Kontrola izby\",\"disciplinaryStatus\":\"PRIPOMENUTIE\",\"orgRole\":\"PC_KLUB\"}";
        for (String role : List.of("STUDENT", "TEACHER", "REGISTRAR")) {
            String token = jwtService.generateToken(1L, role, role);
            mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/portal/dormitories/7/resident")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isForbidden());
        }
        org.mockito.Mockito.verify(maisPortalService, org.mockito.Mockito.never())
                .updateResidentRecord(any(), any(), any(), any(), org.mockito.ArgumentMatchers.anyBoolean(), any(), any());

        String ubytovackaToken = jwtService.generateToken(11L, "UBYTOVACKA", "UBYTOVACKA");
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/portal/dormitories/7/resident")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ubytovackaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk());
        org.mockito.Mockito.verify(maisPortalService).updateResidentRecord(
                7L, "PC_KLUB", "PRIPOMENUTIE", new java.math.BigDecimal("20"), false, "Kontrola izby", "UBYTOVACKA");
    }

    @Test
    void residentUpdate_withInvalidValues_returns400() throws Exception {
        String ubytovackaToken = jwtService.generateToken(11L, "UBYTOVACKA", "UBYTOVACKA");
        for (String body : List.of("{\"orgRole\":\"SEF\"}", "{\"addFineEur\":-5}", "{\"addFineEur\":9999}")) {
            mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/portal/dormitories/7/resident")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + ubytovackaToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    void teacherAndRegistrar_haveNoAccessToDormitoryData() throws Exception {
        for (String role : List.of("TEACHER", "REGISTRAR")) {
            String token = jwtService.generateToken(9L, role, role);
            // cudzie žiadosti o ubytovanie
            mockMvc.perform(get("/api/portal/dormitories").param("studentId", "1")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                    .andExpect(status().isForbidden());
            // pridelenie izby
            mockMvc.perform(post("/api/portal/dormitories/1/decision")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"status\":\"PRIDELENE\",\"assignedRoom\":\"B/412\"}"))
                    .andExpect(status().isForbidden());
            // podanie žiadosti za iného študenta
            mockMvc.perform(post("/api/portal/dormitories")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"studentId\":1,\"dormitoryName\":\"ŠD Jedlíkova 9 (SDJ9)\",\"roomType\":\"Bunka\",\"distanceKm\":100,\"assignedRoom\":\"B/412\"}"))
                    .andExpect(status().isForbidden());
        }
        // bez parametra dostane vyučujúci iba vlastné (prázdne) dáta, nie zoznam všetkých ubytovaných
        String teacherToken = jwtService.generateToken(8L, "TEACHER", "TEACHER");
        mockMvc.perform(get("/api/portal/dormitories").header(HttpHeaders.AUTHORIZATION, "Bearer " + teacherToken))
                .andExpect(status().isOk());
        org.mockito.Mockito.verify(maisPortalService).getDormitoryApplications(8L);
        org.mockito.Mockito.verify(maisPortalService, org.mockito.Mockito.never()).getDormitoryApplications(null);
    }

    @Test
    void profileValidation_rejectsVariousInvalidPhonesAndIbans() throws Exception {
        String studentToken = jwtService.generateToken(1L, "AIS2026001", "STUDENT");
        List<String> invalid = List.of(
                "{\"phone\":\"0905123456\",\"iban\":\"SK8975000000004012345678\"}",     // bez predvoľby +
                "{\"phone\":\"+421 905 ABC\",\"iban\":\"SK8975000000004012345678\"}",   // písmená
                "{\"phone\":\"+421 905 123 456\",\"iban\":\"SK89750000\"}",             // krátky SK IBAN
                "{\"phone\":\"+421 905 123 456\",\"iban\":\"sk8975000000004012345678\"}", // malé písmená
                "{\"phone\":\"\",\"iban\":\"\"}");
        for (String body : invalid) {
            mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/portal/profile")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors").exists());
        }
    }

    // --- Matice prístupu podľa roly (každý riadok = samostatný test) ------------------------------

    private String token(String role) {
        return "Bearer " + jwtService.generateToken(9L, role, role);
    }

    @ParameterizedTest(name = "{0} prideľuje izbu → HTTP {1}")
    @CsvSource({"STUDENT, 403", "TEACHER, 403", "REGISTRAR, 403", "UBYTOVACKA, 200", "ADMIN, 200"})
    void dormitoryDecision_byRole(String role, int expected) throws Exception {
        mockMvc.perform(post("/api/portal/dormitories/1/decision")
                        .header(HttpHeaders.AUTHORIZATION, token(role))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PRIDELENE\",\"assignedRoom\":\"A/605\"}"))
                .andExpect(status().is(expected));
    }

    @ParameterizedTest(name = "{0} mení evidenciu ubytovaného → HTTP {1}")
    @CsvSource({"STUDENT, 403", "TEACHER, 403", "REGISTRAR, 403", "UBYTOVACKA, 200", "ADMIN, 200"})
    void residentRecord_byRole(String role, int expected) throws Exception {
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/portal/dormitories/7/resident")
                        .header(HttpHeaders.AUTHORIZATION, token(role))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"orgRole\":\"PC_KLUB\"}"))
                .andExpect(status().is(expected));
    }

    @ParameterizedTest(name = "{0} číta cudzie žiadosti o ubytovanie → HTTP {1}")
    @CsvSource({"STUDENT, 403", "TEACHER, 403", "REGISTRAR, 403", "UBYTOVACKA, 200", "ADMIN, 200"})
    void foreignDormitoryApplications_byRole(String role, int expected) throws Exception {
        mockMvc.perform(get("/api/portal/dormitories").param("studentId", "1")
                        .header(HttpHeaders.AUTHORIZATION, token(role)))
                .andExpect(status().is(expected));
    }

    @ParameterizedTest(name = "{0} rozhoduje žiadosť študenta → HTTP {1}")
    @CsvSource({"STUDENT, 403", "TEACHER, 403", "UBYTOVACKA, 403", "REGISTRAR, 200", "ADMIN, 200"})
    void studentRequestDecision_byRole(String role, int expected) throws Exception {
        mockMvc.perform(post("/api/portal/requests/1/decision")
                        .header(HttpHeaders.AUTHORIZATION, token(role))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SCHVALENA\",\"registrarComment\":\"OK\"}"))
                .andExpect(status().is(expected));
    }

    @ParameterizedTest(name = "{0} zverejňuje oznam → HTTP {1}")
    @CsvSource({"STUDENT, 403", "TEACHER, 201", "REGISTRAR, 201", "UBYTOVACKA, 201", "ADMIN, 201"})
    void announcement_byRole(String role, int expected) throws Exception {
        mockMvc.perform(post("/api/portal/announcements")
                        .header(HttpHeaders.AUTHORIZATION, token(role))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"facultyCode\":\"FEI\",\"category\":\"INFO\",\"title\":\"Oznam\",\"body\":\"Text\",\"authorName\":\"X\",\"important\":false}"))
                .andExpect(status().is(expected));
    }

    @ParameterizedTest(name = "bez prihlásenia {0} → HTTP 401")
    @ValueSource(strings = {"/api/portal/dormitories", "/api/portal/dormitories/occupancy", "/api/portal/profile", "/api/portal/requests"})
    void portalEndpointsRequireLogin(String path) throws Exception {
        mockMvc.perform(get(path)).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest(name = "neplatný telefón \"{0}\" → HTTP 400")
    @ValueSource(strings = {"0905123456", "+421 905 ABC", "+421 12", "volaj mi", "+0 905 123 456", "+421--905123456"})
    void profileRejectsInvalidPhone(String phone) throws Exception {
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/portal/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtService.generateToken(1L, "AIS2026001", "STUDENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"" + phone + "\",\"email\":\"a@b.sk\",\"iban\":\"SK8975000000004012345678\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phone").exists());
    }
}
