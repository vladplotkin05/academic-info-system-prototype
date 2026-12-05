package sk.tuke.ais;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import sk.tuke.ais.modules.portal.MaisPortalService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class DormitoryRulesTest {

    @ParameterizedTest(name = "\"{0}\" → {1}")
    @CsvSource(delimiter = '|', value = {
            "Blok B · Izba 412|B/412",
            "B/412|B/412",
            " b 412 |B/412",
            "SDJ9, Blok C, izba č. 509, 5p.|C/509",
            "A-605|A/605",
            "D.208|D/208",
            "C1001|C/1001",
            "blok a izba 101|A/101",
            "Blok D, izba 208|D/208",
            "  a / 101 |A/101",
            "B412|B/412",
            "c - 309|C/309"
    })
    void normalizeRoom_unifiesFormats(String raw, String expected) {
        assertEquals(expected, MaisPortalService.normalizeRoom(raw));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "\t"})
    void normalizeRoom_blankIsNull(String raw) {
        assertNull(MaisPortalService.normalizeRoom(raw));
    }

    @ParameterizedTest(name = "\"{0}\" bez bloku a čísla ostane \"{1}\"")
    @CsvSource(delimiter = '|', value = {"Nepridelená|NEPRIDELENÁ", "E/412|E/412"})
    void normalizeRoom_unparsableIsUppercased(String raw, String expected) {
        assertEquals(expected, MaisPortalService.normalizeRoom(raw));
    }

    @ParameterizedTest(name = "VŠP {0}, {1} km, bonus {2} → {3} b.")
    @CsvSource({
            "1.0, 200, 0, 200",
            "2.5, 165, 55, 188",
            "0.0, 20, , 10",
            "4.0, 0, 0, 0",
            "1.75, 100, 0, 125",
            "3.1, 50, 0, 55",
            "1.0, 1000, 0, 200",
            "1.0, 0, 300, 355",
            "1.0, 0, -500, -80",
            "5.0, 10, 0, 5",
            "0.5, 0, 0, 100",
            "-1.0, 0, 0, 0"
    })
    void calculateDormitoryPoints(double vsp, int km, Integer bonus, int expected) {
        assertEquals(expected, MaisPortalService.calculateDormitoryPoints(vsp, km, bonus));
    }
}
