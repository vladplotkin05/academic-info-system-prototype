package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import sk.tuke.ais.domain.Course;
import sk.tuke.ais.domain.Grade;
import sk.tuke.ais.domain.Student;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** Pravidlá hodnotenia podľa študijného poriadku: hranice známok, zápočet 0 – 40 b., skúška 0 – 60 b. */
class GradeDomainRulesTest {

    private static Student student() {
        Student s = new Student("AIS2026001", "Jana", "Uhliarová", "hash");
        s.setId(1L);
        return s;
    }

    private static Course course() {
        Course c = new Course("PSI", "Pokročilé softvérové inžinierstvo", 6, 30);
        c.setId(10L);
        return c;
    }

    @ParameterizedTest(name = "{0} % → {1}")
    @CsvSource({
            "100, A", "91, A", "90, B", "81, B", "80, C", "71, C",
            "70, D", "61, D", "60, E", "51, E", "50, FX", "0, FX"
    })
    void gradeFromPercentage_respectsBoundaries(int percentage, String expected) {
        assertEquals(expected, Grade.gradeFromPercentage(percentage));
    }

    @ParameterizedTest(name = "{0} % je mimo rozsahu")
    @ValueSource(ints = {-1, 101, 150, -100})
    void gradeFromPercentage_rejectsOutOfRange(int percentage) {
        assertThrows(IllegalArgumentException.class, () -> Grade.gradeFromPercentage(percentage));
    }

    @Test
    void gradeFromPercentage_rejectsNull() {
        assertThrows(IllegalArgumentException.class, () -> Grade.gradeFromPercentage(null));
    }

    @ParameterizedTest(name = "akademický rok \"{0}\" je neplatný")
    @ValueSource(strings = {"2026", "26/27", "2026-2027", "", "2026/27", "rok"})
    void constructor_rejectsInvalidAcademicYear(String year) {
        assertThrows(IllegalArgumentException.class, () -> new Grade(student(), course(), 80, year));
    }

    @Test
    void constructor_rejectsMissingStudentOrCourse() {
        assertThrows(IllegalArgumentException.class, () -> new Grade(null, course(), 80, "2026/2027"));
        assertThrows(IllegalArgumentException.class, () -> new Grade(student(), null, 80, "2026/2027"));
    }

    @Test
    void constructor_derivesLetterGrade() {
        Grade g = new Grade(student(), course(), 87, "2026/2027");
        assertEquals("B", g.getGradeValue());
        assertEquals(87, g.getPercentage());
    }

    @ParameterizedTest(name = "zápočet {0} + skúška {1} (len zápočet={2}) → {3} % / {4}")
    @CsvSource({
            "40, 60, false, 100, A",
            "35, 52, false, 87, B",
            "21, 30, false, 51, E",
            "21, 29, false, 50, FX",
            "20, 60, false, 80, FX",
            "30, 0, false, 30, FX",
            "21, 0, true, 21, Z",
            "40, 0, true, 40, Z",
            "20, 0, true, 20, FX",
            "0, 0, true, 0, FX"
    })
    void applyBreakdown_computesPercentageAndGrade(int zapocet, int skuska, boolean onlyZapocet, int pct, String grade) {
        Grade g = new Grade(student(), course(), 0, "2026/2027");
        g.applyBreakdown(zapocet, skuska, onlyZapocet);
        assertEquals(pct, g.getPercentage());
        assertEquals(grade, g.getGradeValue());
    }

    @Test
    void applyBreakdown_onlyZapocet_clearsExamPoints() {
        Grade g = new Grade(student(), course(), 0, "2026/2027");
        g.applyBreakdown(30, 50, false);
        g.applyBreakdown(25, null, true);
        assertNull(g.getSkuskaPoints());
        assertEquals("Z", g.getGradeValue());
    }

    @ParameterizedTest(name = "zápočet {0}, skúška {1} → chyba")
    @CsvSource({"-1, 30", "41, 30", "20, -1", "20, 61"})
    void applyBreakdown_rejectsPointsOutOfRange(int zapocet, int skuska) {
        Grade g = new Grade(student(), course(), 0, "2026/2027");
        assertThrows(IllegalArgumentException.class, () -> g.applyBreakdown(zapocet, skuska, false));
    }

    @Test
    void applyBreakdown_examRequiredWhenNotOnlyZapocet() {
        Grade g = new Grade(student(), course(), 0, "2026/2027");
        assertThrows(IllegalArgumentException.class, () -> g.applyBreakdown(30, null, false));
    }

    @Test
    void update_resetsBreakdown() {
        Grade g = new Grade(student(), course(), 0, "2026/2027");
        g.applyBreakdown(30, 50, false);
        g.update(65, "2026/2027");
        assertEquals("D", g.getGradeValue());
        assertNull(g.getZapocetPoints());
        assertNull(g.getSkuskaPoints());
        assertFalse(Boolean.TRUE.equals(g.getZapocetOnly()));
    }
}
