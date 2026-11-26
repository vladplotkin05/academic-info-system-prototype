package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.domain.StudentRole;
import sk.tuke.ais.modules.audit.AuditLogService;
import sk.tuke.ais.modules.theses.Thesis;
import sk.tuke.ais.modules.theses.ThesisRepository;
import sk.tuke.ais.modules.theses.ThesisService;
import sk.tuke.ais.modules.theses.ThesisTopic;
import sk.tuke.ais.modules.theses.ThesisTopicRepository;
import sk.tuke.ais.repository.NotificationRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.service.PdfExportService;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ThesisServiceTest {

    @Mock
    private ThesisTopicRepository topicRepository;
    @Mock
    private ThesisRepository thesisRepository;
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private AuditLogService auditLogService;
    @Mock
    private PdfExportService pdfExportService;

    @InjectMocks
    private ThesisService thesisService;

    @Test
    void applyAndAssignTopic_whenTopicAlreadyAssigned_throwsDomainException() {
        Student supervisor = new Student("TEACHER", "Peter", "Skúšobný", "hash");
        supervisor.setId(5L);
        supervisor.setRole(StudentRole.TEACHER);
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        student.setId(1L);
        ThesisTopic topic = new ThesisTopic("Téma 1", "Topic 1", "Popis", "DP", "INFORMATIKA-ING", "KPI", supervisor, "ZVEREJNENA");
        topic.setId(10L);

        when(topicRepository.findById(10L)).thenReturn(Optional.of(topic));
        when(studentRepository.findById(1L)).thenReturn(Optional.of(student));
        when(thesisRepository.existsByTopic_Id(10L)).thenReturn(true);

        assertThrows(ThesisService.ThesisDomainException.class,
                () -> thesisService.applyAndAssignTopic(10L, 1L));
    }

    @Test
    void uploadThesisPdf_registersCrzpAndStoresPdfBinary() {
        Student supervisor = new Student("TEACHER", "Peter", "Skúšobný", "hash");
        supervisor.setId(5L);
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        student.setId(1L);
        ThesisTopic topic = new ThesisTopic("Téma 1", "Topic 1", "Popis", "DP", "INFORMATIKA-ING", "KPI", supervisor, "PRIDELENA");
        topic.setId(10L);
        Thesis thesis = new Thesis(topic, student, supervisor, "V_RIESENI");
        thesis.setId(22L);

        when(thesisRepository.findById(22L)).thenReturn(Optional.of(thesis));
        when(thesisRepository.save(any(Thesis.class))).thenAnswer(inv -> inv.getArgument(0));

        byte[] samplePdf = "%PDF-1.4 sample".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile file = new MockMultipartFile("file", "DP_Uhliarova.pdf", "application/pdf", samplePdf);

        ThesisService.ThesisDto dto = thesisService.uploadThesisPdf(
                22L, file, null, "Abstrakt práce", "Java, Spring", true);

        assertEquals("DP_Uhliarova.pdf", dto.fileName());
        assertEquals("V_KONTROLE_CRZP", dto.status());
        assertNotNull(dto.crzpExternalId());
        assertTrue(Boolean.TRUE.equals(dto.hasPdfBinary()));
        assertArrayEquals(samplePdf, thesis.getPdfData());
        verify(auditLogService).record(any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void downloadThesisPdf_whenSeededWithoutBinary_generatesRealPdfViaPdfExportService() {
        Student supervisor = new Student("TEACHER", "Peter", "Skúšobný", "hash");
        supervisor.setId(5L);
        Student student = new Student("AIS2026002", "Peter", "Novák", "hash");
        student.setId(2L);
        ThesisTopic topic = new ThesisTopic("Téma", "Topic", "Popis", "BP", "KYBER-BC", "KEMT", supervisor, "PRIDELENA");
        Thesis thesis = new Thesis(topic, student, supervisor, "PRIPRAVENA_NA_OBHAJOBU");
        thesis.setId(30L);
        thesis.setFileName("BP_Novak.pdf");

        byte[] generated = "%PDF-1.4 generated".getBytes(StandardCharsets.US_ASCII);
        when(thesisRepository.findById(30L)).thenReturn(Optional.of(thesis));
        when(pdfExportService.generateThesisDocumentPdf(
                any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
                .thenReturn(generated);

        ThesisService.DownloadedThesisPdf result = thesisService.downloadThesisPdf(30L);

        assertEquals("BP_Novak.pdf", result.fileName());
        assertEquals("application/pdf", result.contentType());
        assertArrayEquals(generated, result.data());
    }
}
