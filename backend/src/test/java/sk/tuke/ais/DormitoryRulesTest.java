package sk.tuke.ais;

import org.junit.jupiter.api.Test;
import sk.tuke.ais.modules.portal.MaisPortalService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class DormitoryRulesTest {

    @Test
    void normalizeRoom_unifiesLegacyAndNewFormats() {
        assertEquals("B/412", MaisPortalService.normalizeRoom("Blok B · Izba 412"));
        assertEquals("B/412", MaisPortalService.normalizeRoom("B/412"));
        assertEquals("B/412", MaisPortalService.normalizeRoom(" b 412 "));
        assertEquals("C/509", MaisPortalService.normalizeRoom("SDJ9, Blok C, izba č. 509, 5p."));
        assertNull(MaisPortalService.normalizeRoom("  "));
    }

    @Test
    void calculateDormitoryPoints_usesWeightedAverageDistanceAndBonus() {
        // VŠP 1,0 → 100 b., 200 km → 100 b.
        assertEquals(200, MaisPortalService.calculateDormitoryPoints(1.0, 200, 0));
        // VŠP 2,5 → 50 b., 165 km → 83 b., bonus 55 b.
        assertEquals(188, MaisPortalService.calculateDormitoryPoints(2.5, 165, 55));
        // bez známok → 0 b. za prospech
        assertEquals(10, MaisPortalService.calculateDormitoryPoints(0.0, 20, null));
    }
}
