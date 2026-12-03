package sk.tuke.ais;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DormitoryResidentServiceTest {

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

    private DormitoryApplication residence;

    @BeforeEach
    void setUp() {
        Student jana = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        jana.setId(1L);
        residence = new DormitoryApplication(jana, "2026/2027", "ŠD Jedlíkova 9 (SDJ9)", "Bunka 2+2",
                165, 300, new BigDecimal("96.00"), "UBYTOVANY", "B/412");
        residence.setId(7L);
        lenient().when(dormitoryRepository.findById(7L)).thenReturn(Optional.of(residence));
        lenient().when(dormitoryRepository.save(any(DormitoryApplication.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void finesAccumulateAndAreStoredWithReason_thenCanBeCleared() {
        service.updateResidentRecord(7L, null, null, new BigDecimal("20"), false, "Hluk po 22:00", "UBYTOVACKA");
        MaisPortalService.DormitoryDto dto = service.updateResidentRecord(7L, null, null, new BigDecimal("15.50"), false, null, "UBYTOVACKA");

        assertEquals(new BigDecimal("35.50"), dto.fineEur());
        assertEquals("Porušenie Domového poriadku ŠDaJ TUKE", dto.fineReason());
        verify(notificationRepository, org.mockito.Mockito.times(2)).save(any());

        MaisPortalService.DormitoryDto cleared = service.updateResidentRecord(7L, null, null, null, true, null, "UBYTOVACKA");
        assertEquals(BigDecimal.ZERO, cleared.fineEur());
        assertNull(cleared.fineReason());
    }

    @Test
    void orgRoleAndDisciplinaryStatusAreSaved() {
        MaisPortalService.DormitoryDto dto = service.updateResidentRecord(7L, "stud_rada", "NAPOMENUTIE_DOGANA", null, false, null, "UBYTOVACKA");

        assertEquals("STUD_RADA", dto.orgRole());
        assertEquals("NAPOMENUTIE_DOGANA", dto.disciplinaryStatus());
        verify(dormitoryRepository).save(residence);
        verify(auditLogService).record(any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void invalidValuesAreRejected() {
        assertThrows(IllegalArgumentException.class,
                () -> service.updateResidentRecord(7L, "SEF_INTERNATU", null, null, false, null, "UBYTOVACKA"));
        assertThrows(IllegalArgumentException.class,
                () -> service.updateResidentRecord(7L, null, "VYHODIT", null, false, null, "UBYTOVACKA"));
        assertThrows(IllegalArgumentException.class,
                () -> service.updateResidentRecord(7L, null, null, new BigDecimal("-5"), false, null, "UBYTOVACKA"));
        assertThrows(IllegalArgumentException.class,
                () -> service.updateResidentRecord(7L, null, null, new BigDecimal("900"), false, null, "UBYTOVACKA"));
        verify(dormitoryRepository, never()).save(any());
    }

    @Test
    void studentWhoIsNotAccommodated_cannotGetDormRecord() {
        residence.setStatus("PODANA");
        assertThrows(MaisPortalService.PortalException.class,
                () -> service.updateResidentRecord(7L, "PC_KLUB", null, null, false, null, "UBYTOVACKA"));
    }
}
