package sk.tuke.ais.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.Student;
import sk.tuke.ais.exception.StudentNotFoundException;
import sk.tuke.ais.repository.GradeRepository;
import sk.tuke.ais.repository.StudentRepository;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PdfExportService {

    static {
        FontFactory.registerDirectories();
    }

    private static final Color NAVY = new Color(13, 27, 42);
    private static final Color BLUE = new Color(37, 99, 235);
    private static final Color LIGHT_BLUE = new Color(239, 246, 255);
    private static final Color LIGHT_GRAY = new Color(248, 250, 252);

    private final StudentRepository studentRepository;
    private final GradeRepository gradeRepository;

    @Transactional(readOnly = true)
    public byte[] generateStudentGradesPdf(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException(studentId));
        List<Grade> grades = gradeRepository.findAllByStudent_IdOrderByAcademicYearDescCourse_CodeAsc(studentId);
        return generateGradesPdf(student, grades);
    }

    public byte[] generateGradesPdf(Student student, List<Grade> grades) {
        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, output);
            document.open();
            try {
                Font titleFont = font(20, Font.BOLD, NAVY);
                Font bodyFont = font(10, Font.NORMAL, NAVY);
                Font headerFont = font(10, Font.BOLD, Color.WHITE);

                Paragraph title = new Paragraph("Výpis výsledkov štúdia", titleFont);
                title.setAlignment(Element.ALIGN_CENTER);
                title.setSpacingAfter(22);
                document.add(title);

                Paragraph identity = new Paragraph(
                        "Meno: " + student.getFirstName() + "\n"
                                + "Priezvisko: " + student.getLastName() + "\n"
                                + "Osobné číslo: " + student.getPersonalNumber(), bodyFont);
                identity.setSpacingAfter(22);
                document.add(identity);

                PdfPTable table = new PdfPTable(new float[]{4.2f, 1.2f, 1.2f, 2.1f});
                table.setWidthPercentage(100);
                table.setHeaderRows(1);
                addHeader(table, "Predmet", headerFont);
                addHeader(table, "Kredity", headerFont);
                addHeader(table, "Známka", headerFont);
                addHeader(table, "Akademický rok", headerFont);

                for (Grade grade : grades) {
                    addCell(table, grade.getCourse().getName(), bodyFont, Color.WHITE);
                    addCell(table, grade.getCourse().getCredits() + " ECTS", bodyFont, LIGHT_GRAY);
                    addCell(table, grade.getPercentage() + " % (" + grade.getGradeValue() + ")", bodyFont, LIGHT_BLUE);
                    addCell(table, grade.getAcademicYear(), bodyFont, Color.WHITE);
                }
                if (grades.isEmpty()) {
                    PdfPCell empty = new PdfPCell(new Phrase("Zatiaľ nie sú evidované žiadne známky.", bodyFont));
                    empty.setColspan(4);
                    empty.setPadding(10);
                    table.addCell(empty);
                }
                document.add(table);
            } finally {
                document.close();
            }
            return output.toByteArray();
        } catch (DocumentException exception) {
            throw new IllegalStateException("Výpis výsledkov štúdia sa nepodarilo vygenerovať.", exception);
        } catch (java.io.IOException exception) {
            throw new IllegalStateException("Vygenerovaný PDF dokument sa nepodarilo spracovať.", exception);
        }
    }

    private Font font(float size, int style, Color color) {
        Font unicodeFont = FontFactory.getFont("Arial", BaseFont.IDENTITY_H, BaseFont.EMBEDDED, size, style, color);
        if (unicodeFont.getBaseFont() == null) {
            unicodeFont = FontFactory.getFont("DejaVu Sans", BaseFont.IDENTITY_H, BaseFont.EMBEDDED, size, style, color);
        }
        return unicodeFont.getBaseFont() == null
                ? new Font(Font.HELVETICA, size, style, color)
                : unicodeFont;
    }

    private void addHeader(PdfPTable table, String value, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(value, font));
        cell.setBackgroundColor(BLUE);
        cell.setHorizontalAlignment(Element.ALIGN_LEFT);
        cell.setPadding(9);
        cell.setBorderColor(BLUE);
        table.addCell(cell);
    }

    private void addCell(PdfPTable table, String value, Font font, Color background) {
        PdfPCell cell = new PdfPCell(new Phrase(value, font));
        cell.setBackgroundColor(background);
        cell.setPadding(8);
        cell.setBorderColor(new Color(226, 232, 240));
        table.addCell(cell);
    }
}
