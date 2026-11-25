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

    public byte[] generateThesisDocumentPdf(
            String titleSk,
            String titleEn,
            String thesisType,
            String facultyCode,
            String departmentCode,
            String academicYear,
            String studentName,
            String supervisorName,
            String opponentName,
            String crzpCode,
            String similarityText,
            String finalGrade,
            String abstractSk,
            String keywords,
            String supervisorReview,
            String opponentReview) {
        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, output);
            document.open();
            try {
                Font uniFont = font(11, Font.BOLD, BLUE);
                Font titleFont = font(16, Font.BOLD, NAVY);
                Font subFont = font(10, Font.ITALIC, new Color(71, 85, 105));
                Font sectionFont = font(11, Font.BOLD, NAVY);
                Font bodyFont = font(10, Font.NORMAL, NAVY);
                Font headerFont = font(10, Font.BOLD, Color.WHITE);

                Paragraph uni = new Paragraph(
                        "TECHNICKÁ UNIVERZITA V KOŠICIACH • " + (facultyCode != null ? facultyCode : "FEI")
                                + " (" + (departmentCode != null ? departmentCode : "KPI") + ")",
                        uniFont);
                uni.setAlignment(Element.ALIGN_CENTER);
                uni.setSpacingAfter(6);
                document.add(uni);

                String typeLabel = "BP".equalsIgnoreCase(thesisType)
                        ? "BAKALÁRSKA PRÁCA — SPREVODNÝ PROTOKOL CRZP"
                        : "DizP".equalsIgnoreCase(thesisType)
                        ? "DIZERTAČNÁ PRÁCA — SPREVODNÝ PROTOKOL CRZP"
                        : "DIPLOMOVÁ PRÁCA — SPREVODNÝ PROTOKOL CRZP";
                Paragraph docType = new Paragraph(typeLabel, sectionFont);
                docType.setAlignment(Element.ALIGN_CENTER);
                docType.setSpacingAfter(14);
                document.add(docType);

                Paragraph title = new Paragraph(titleSk != null ? titleSk : "Záverečná práca TUKE", titleFont);
                title.setAlignment(Element.ALIGN_CENTER);
                title.setSpacingAfter(6);
                document.add(title);

                if (titleEn != null && !titleEn.isBlank()) {
                    Paragraph en = new Paragraph(titleEn, subFont);
                    en.setAlignment(Element.ALIGN_CENTER);
                    en.setSpacingAfter(18);
                    document.add(en);
                }

                PdfPTable meta = new PdfPTable(new float[]{2.4f, 4.6f});
                meta.setWidthPercentage(100);
                addHeader(meta, "Parameter evidencie MAIS / CRZP", headerFont);
                addHeader(meta, "Hodnota", headerFont);

                addCell(meta, "Autor záverečnej práce", bodyFont, LIGHT_GRAY);
                addCell(meta, studentName != null ? studentName : "—", bodyFont, Color.WHITE);

                addCell(meta, "Vedúci práce (Školiteľ)", bodyFont, LIGHT_GRAY);
                addCell(meta, supervisorName != null ? supervisorName : "—", bodyFont, Color.WHITE);

                addCell(meta, "Oponent práce", bodyFont, LIGHT_GRAY);
                addCell(meta, opponentName != null ? opponentName : "doc. Ing. Milan Varga, PhD.", bodyFont, Color.WHITE);

                addCell(meta, "Akademický rok", bodyFont, LIGHT_GRAY);
                addCell(meta, academicYear != null ? academicYear : "2026/2027", bodyFont, Color.WHITE);

                addCell(meta, "Evidenčný protokol CRZP SR", bodyFont, LIGHT_GRAY);
                addCell(meta, crzpCode != null ? crzpCode : "CRZP-TUKE-2027", bodyFont, LIGHT_BLUE);

                addCell(meta, "Výsledok kontroly originality (Plagoff)", bodyFont, LIGHT_GRAY);
                addCell(meta, similarityText != null ? similarityText : "6.4 % (pod limitom)", bodyFont, LIGHT_BLUE);

                addCell(meta, "Výsledné hodnotenie obhajoby", bodyFont, LIGHT_GRAY);
                addCell(meta, finalGrade != null && !finalGrade.isBlank() ? finalGrade : "V konaní / pred obhajobou", bodyFont, Color.WHITE);

                meta.setSpacingAfter(18);
                document.add(meta);

                Paragraph absTitle = new Paragraph("Anotácia / Abstrakt záverečnej práce", sectionFont);
                absTitle.setSpacingAfter(6);
                document.add(absTitle);

                Paragraph absBody = new Paragraph(
                        abstractSk != null && !abstractSk.isBlank()
                                ? abstractSk
                                : "Práca sa zaoberá návrhom, implementáciou a experimentálnym overením inžinierskeho riešenia na Technickej univerzite v Košiciach.",
                        bodyFont);
                absBody.setSpacingAfter(12);
                document.add(absBody);

                if (keywords != null && !keywords.isBlank()) {
                    Paragraph kw = new Paragraph("Kľúčové slová: " + keywords, bodyFont);
                    kw.setSpacingAfter(14);
                    document.add(kw);
                }

                if (supervisorReview != null && !supervisorReview.isBlank()) {
                    Paragraph sr = new Paragraph("Posudok vedúceho práce:\n" + supervisorReview, bodyFont);
                    sr.setSpacingAfter(10);
                    document.add(sr);
                }
                if (opponentReview != null && !opponentReview.isBlank()) {
                    Paragraph or = new Paragraph("Posudok oponenta práce:\n" + opponentReview, bodyFont);
                    or.setSpacingAfter(10);
                    document.add(or);
                }
            } finally {
                document.close();
            }
            return output.toByteArray();
        } catch (DocumentException | java.io.IOException ex) {
            throw new IllegalStateException("PDF dokument záverečnej práce sa nepodarilo vygenerovať.", ex);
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
