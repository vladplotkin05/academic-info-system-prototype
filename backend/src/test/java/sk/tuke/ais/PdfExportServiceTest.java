package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.StudentRepository;
import sk.tuke.ais.service.PdfExportService;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertTrue;

@ExtendWith(MockitoExtension.class)
class PdfExportServiceTest {

    @Mock
    private StudentRepository studentRepository;
    @Mock
    private GradeRepository gradeRepository;

    @InjectMocks
    private PdfExportService pdfExportService;

    @Test
    void generateGradesPdf_producesValidPdfBinary() {
        Student student = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        Course course = new Course("ATIK1", "Aktuálne trendy v informatike", 6, 40);
        Grade grade = new Grade(student, course, 94, "2025/2026");

        byte[] bytes = pdfExportService.generateGradesPdf(student, List.of(grade));

        assertTrue(bytes.length > 200);
        String header = new String(bytes, 0, 5, StandardCharsets.US_ASCII);
        assertTrue(header.startsWith("%PDF-"));
    }

    @Test
    void generateThesisDocumentPdf_producesValidPdfBinary() {
        byte[] bytes = pdfExportService.generateThesisDocumentPdf(
                "Architektúra MAIS TUKE",
                "MAIS TUKE Architecture",
                "DP",
                "FEI",
                "KPI",
                "2026/2027",
                "Jana Uhliarová (AIS2026001)",
                "doc. Ing. Peter Skúšobný, PhD.",
                "Ing. Lucia Šimková, PhD.",
                "CRZP-TUKE-2027-10001",
                "5.2 %",
                "A",
                "Abstrakt diplomovej práce.",
                "Spring Boot, React, PostgreSQL",
                "Výborná práca.",
                "Odporúčam k obhajobe."
        );

        assertTrue(bytes.length > 200);
        String header = new String(bytes, 0, 5, StandardCharsets.US_ASCII);
        assertTrue(header.startsWith("%PDF-"));
    }
}
