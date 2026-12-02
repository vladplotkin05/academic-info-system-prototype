package sk.tuke.ais;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.TestPropertySource;
import sk.tuke.ais.api.EnrollmentController;
import sk.tuke.ais.api.EnrollmentResponse;
import sk.tuke.ais.config.SecurityConfig;
import sk.tuke.ais.domain.EnrollmentStatus;
import sk.tuke.ais.exception.CourseFullException;
import sk.tuke.ais.exception.PrerequisiteNotMetException;
import sk.tuke.ais.security.AisAuthorizationService;
import sk.tuke.ais.security.JwtService;
import sk.tuke.ais.service.EnrollmentService;
import sk.tuke.ais.service.TimetableService;

import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = EnrollmentController.class)
@Import({SecurityConfig.class, JwtService.class, AisAuthorizationService.class})
@TestPropertySource(properties = "ais.security.jwt-secret=test-secret-for-enrollment-controller-tests")
class EnrollmentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockBean
    private EnrollmentService enrollmentService;

    @MockBean
    private TimetableService timetableService;

    private String studentToken;

    @BeforeEach
    void setUpToken() {
        studentToken = jwtService.generateToken(1L, "AIS2026001", "STUDENT");
    }

    @Test
    void enroll_whenUnauthenticated_returns401ProblemDetail() throws Exception {
        mockMvc.perform(post("/api/enrollments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":2}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void enroll_whenServiceSucceeds_returns201AndEnrollment() throws Exception {
        // Given
        EnrollmentResponse response = new EnrollmentResponse(
                42L, 1L, 2L, "PRO1", "Programovanie I", EnrollmentStatus.ENROLLED, null);
        when(enrollmentService.enrollStudent(1L, 2L)).thenReturn(response);

        // When / Then
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":2}"))
                .andExpect(status().isCreated())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").value(42))
                .andExpect(jsonPath("$.studentId").value(1))
                .andExpect(jsonPath("$.courseId").value(2))
                .andExpect(jsonPath("$.courseCode").value("PRO1"))
                .andExpect(jsonPath("$.status").value("ENROLLED"));
    }

    @Test
    void enroll_whenPrerequisiteIsMissing_returns400ProblemDetail() throws Exception {
        // Given
        when(enrollmentService.enrollStudent(1L, 2L))
                .thenThrow(new PrerequisiteNotMetException("PRO2", List.of("PRO1")));

        // When / Then
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":2}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.title", containsString("Prerekvizita")))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail", containsString("PRO2")))
                .andExpect(jsonPath("$.detail", containsString("PRO1")))
                .andExpect(jsonPath("$.missingPrerequisites[0]").value("PRO1"));
    }

    @Test
    void enroll_whenCourseIsFull_returns409ProblemDetail() throws Exception {
        // Given
        when(enrollmentService.enrollStudent(1L, 2L))
                .thenThrow(new CourseFullException("DBS", 24));

        // When / Then
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":2}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.title", containsString("Kapacita")))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail", containsString("DBS")))
                .andExpect(jsonPath("$.detail", containsString("24")));
    }
}
