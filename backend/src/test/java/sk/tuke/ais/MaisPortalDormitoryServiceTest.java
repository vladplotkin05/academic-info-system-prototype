package sk.tuke.ais;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.modules.portal.*;
import sk.tuke.ais.modules.study.StudyAgendaService;
import sk.tuke.ais.repository.CourseRepository;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/** Obsadenosť izieb, kapacita 2 osoby a body žiadosti na úrovni služby (repozitáre sú mocky). */
@ExtendWith(MockitoExtension.class)
class MaisPortalDormitoryServiceTest {

    @Mock private DormitoryApplicationRepository dormitoryRepository;
    @Mock private CourseSurveyRepository surveyRepository;
    @Mock private FinanceRecordRepository financeRepository;
    @Mock private AnnouncementRepository announcementRepository;
    @Mock private StudentRequestRepository studentRequestRepository;
    @Mock private StudentRepository studentRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private GradeRepository gradeRepository;
    @Mock private StudyAgendaService studyAgendaService;

    @InjectMocks
    private MaisPortalService service;

    private Student jana;
    private Student martina;
    private Student peter;

    private static Student student(long id, String number) {
        Student s = new Student(number, "Meno" + id, "Priezvisko", "hash");
        s.setId(id);
        return s;
    }

    private static DormitoryApplication residence(long id, Student s, String status, String room) {
        DormitoryApplication a = new DormitoryApplication(s, "2026/2027", "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2",
                150, 300, new BigDecimal("96.00"), status, room);
        a.setId(id);
        return a;
    }

    @BeforeEach
    void setUp() {
        jana = student(1, "AIS2026001");
        martina = student(2, "AIS2026014");
        peter = student(3, "AIS2026002");
        lenient().when(dormitoryRepository.save(any(DormitoryApplication.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void roomOccupancy_countsOnlyAssignedAndAccommodated_withUnifiedRoomFormat() {
        lenient().when(dormitoryRepository.findAll()).thenReturn(List.of(
                residence(1, jana, "UBYTOVANY", "Blok B · Izba 412"),
                residence(2, martina, "PRIDELENE", "B/412"),
                residence(3, peter, "PODANA", "A/605"),
                residence(4, student(4, "X"), "UBYTOVANY", "a-605"),
                residence(5, student(5, "Y"), "ZAMIETNUTE", null)));

        assertEquals(Map.of("B/412", 2L, "A/605", 1L), service.getRoomOccupancy());
    }

    @Test
    void decide_rejectsFullRoom() {
        DormitoryApplication request = residence(10, peter, "PODANA", null);
        lenient().when(dormitoryRepository.findById(10L)).thenReturn(Optional.of(request));
        lenient().when(dormitoryRepository.findAll()).thenReturn(List.of(
                residence(1, jana, "UBYTOVANY", "B/412"), residence(2, martina, "UBYTOVANY", "B/412"), request));

        assertThrows(MaisPortalService.PortalException.class,
                () -> service.decideDormitory(10L, "PRIDELENE", "Blok B · Izba 412"));
        verify(dormitoryRepository, never()).save(any());
    }

    @Test
    void decide_assignsFreeRoom_normalizesItAndEndsPreviousResidence() {
        DormitoryApplication previous = residence(5, peter, "UBYTOVANY", "C/301");
        DormitoryApplication request = residence(10, peter, "PODANA", null);
        lenient().when(dormitoryRepository.findById(10L)).thenReturn(Optional.of(request));
        lenient().when(dormitoryRepository.findAll()).thenReturn(List.of(residence(1, jana, "UBYTOVANY", "A/605"), previous, request));
        lenient().when(dormitoryRepository.findAllByStudent_IdOrderByCreatedAtDesc(3L)).thenReturn(List.of(request, previous));

        MaisPortalService.DormitoryDto dto = service.decideDormitory(10L, "PRIDELENE", "Blok A · Izba 605");

        assertEquals("PRIDELENE", dto.status());
        assertEquals("A/605", dto.assignedRoom());
        assertEquals("UKONCENE", previous.getStatus());
        verify(notificationRepository).save(any());
    }

    @Test
    void decide_ownPreviousResidenceInSameRoomDoesNotCountTowardsCapacity() {
        DormitoryApplication previous = residence(5, peter, "UBYTOVANY", "B/412");
        DormitoryApplication request = residence(10, peter, "PODANA", null);
        lenient().when(dormitoryRepository.findById(10L)).thenReturn(Optional.of(request));
        lenient().when(dormitoryRepository.findAll()).thenReturn(List.of(residence(1, jana, "UBYTOVANY", "B/412"), previous, request));
        lenient().when(dormitoryRepository.findAllByStudent_IdOrderByCreatedAtDesc(3L)).thenReturn(List.of(request, previous));

        assertEquals("B/412", service.decideDormitory(10L, "UBYTOVANY", "B/412").assignedRoom());
    }

    @Test
    void submit_rejectsFullRoom() {
        lenient().when(studentRepository.findById(3L)).thenReturn(Optional.of(peter));
        lenient().when(gradeRepository.findAllByStudent_IdOrderByAcademicYearDescCourse_CodeAsc(3L)).thenReturn(List.of());
        lenient().when(studyAgendaService.calculateWeightedStudyAverage(anyList())).thenReturn(1.5);
        lenient().when(dormitoryRepository.findAll()).thenReturn(List.of(
                residence(1, jana, "UBYTOVANY", "B/412"), residence(2, martina, "PRIDELENE", "B/412")));

        assertThrows(MaisPortalService.PortalException.class, () -> service.submitDormitoryApplication(
                new MaisPortalService.CreateDormitoryRequest(3L, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2", 120, "B/412", 0)));
    }

    @Test
    void submit_computesPointsFromWeightedAverageDistanceAndBonus() {
        lenient().when(studentRepository.findById(3L)).thenReturn(Optional.of(peter));
        lenient().when(gradeRepository.findAllByStudent_IdOrderByAcademicYearDescCourse_CodeAsc(3L)).thenReturn(List.of());
        lenient().when(studyAgendaService.calculateWeightedStudyAverage(anyList())).thenReturn(2.5);
        lenient().when(dormitoryRepository.findAll()).thenReturn(List.of());
        lenient().when(dormitoryRepository.findFirstByStudent_IdAndAcademicYearAndStatusInOrderByCreatedAtDesc(anyLong(), anyString(), anyCollection()))
                .thenReturn(Optional.empty());

        MaisPortalService.DormitoryDto dto = service.submitDormitoryApplication(
                new MaisPortalService.CreateDormitoryRequest(3L, "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2", 165, "b 412", 55));

        assertEquals(188, dto.pointsCalculated());
        assertEquals("B/412", dto.assignedRoom());
        assertEquals("PODANA", dto.status());
    }

    @ParameterizedTest(name = "funkcia v ŠD {0} sa uloží")
    @ValueSource(strings = {"NONE", "STUD_RADA", "STUD_POLICIA", "PC_KLUB", "BEST_IAESTE"})
    void residentRecord_savesEachOrgRole(String role) {
        lenient().when(dormitoryRepository.findById(7L)).thenReturn(Optional.of(residence(7, jana, "UBYTOVANY", "B/412")));
        assertEquals(role, service.updateResidentRecord(7L, role, null, null, false, null, "UBYTOVACKA").orgRole());
    }

    @ParameterizedTest(name = "disciplinárny záznam {0} sa uloží")
    @ValueSource(strings = {"CLEAN", "PRIPOMENUTIE", "NAPOMENUTIE_DOGANA", "PODMIENECNE_VYLUCENIE"})
    void residentRecord_savesEachDisciplinaryStatus(String status) {
        lenient().when(dormitoryRepository.findById(7L)).thenReturn(Optional.of(residence(7, jana, "PRIDELENE", "B/412")));
        assertEquals(status, service.updateResidentRecord(7L, null, status, null, false, null, "UBYTOVACKA").disciplinaryStatus());
    }

    @Test
    void residentRecord_unknownApplicationIsRejected() {
        lenient().when(dormitoryRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(MaisPortalService.PortalException.class,
                () -> service.updateResidentRecord(99L, "PC_KLUB", null, null, false, null, "UBYTOVACKA"));
    }
}
