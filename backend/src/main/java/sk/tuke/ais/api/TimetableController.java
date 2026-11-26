package sk.tuke.ais.api;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import sk.tuke.ais.service.TimetableService;

import java.nio.charset.StandardCharsets;

@RestController
@RequiredArgsConstructor
public class TimetableController {

    private final TimetableService timetableService;

    @GetMapping(
            value = {
                    "/api/timetable/{studentId}/export",
                    "/api/timetables/{studentId}/export-ics"
            },
            produces = "text/calendar"
    )
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #studentId)")
    public ResponseEntity<byte[]> exportTimetable(@PathVariable Long studentId) {
        byte[] calendar = timetableService.exportStudentTimetable(studentId)
                .getBytes(StandardCharsets.UTF_8);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(new MediaType("text", "calendar", StandardCharsets.UTF_8));
        headers.setContentDisposition(ContentDisposition.attachment().filename("rozvrh_tuke.ics").build());
        return ResponseEntity.ok().headers(headers).body(calendar);
    }
}
