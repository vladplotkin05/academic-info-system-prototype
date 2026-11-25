package sk.tuke.ais.modules.portal;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/portal")
@RequiredArgsConstructor
public class MaisPortalController {

    private final MaisPortalService portalService;

    @GetMapping("/dormitories")
    public List<MaisPortalService.DormitoryDto> getDormitories(@RequestParam(required = false) Long studentId) {
        return portalService.getDormitoryApplications(studentId);
    }

    @PostMapping("/dormitories")
    @ResponseStatus(HttpStatus.CREATED)
    public MaisPortalService.DormitoryDto applyDormitory(@RequestBody MaisPortalService.CreateDormitoryRequest request) {
        return portalService.submitDormitoryApplication(request);
    }

    @PostMapping("/dormitories/{id}/decision")
    public MaisPortalService.DormitoryDto decideDormitory(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return portalService.decideDormitory(id, body.getOrDefault("status", "PRIDELENE"), body.get("assignedRoom"));
    }

    @GetMapping("/surveys")
    public List<MaisPortalService.SurveyDto> getSurveys(@RequestParam(required = false) Long studentId) {
        return portalService.getSurveys(studentId);
    }

    @PostMapping("/surveys")
    @ResponseStatus(HttpStatus.CREATED)
    public MaisPortalService.SurveyDto submitSurvey(@RequestBody MaisPortalService.CreateSurveyRequest request) {
        return portalService.submitSurvey(request);
    }

    @GetMapping("/finance")
    public List<MaisPortalService.FinanceDto> getFinance(@RequestParam(required = false) Long studentId) {
        return portalService.getFinanceRecords(studentId);
    }

    @PostMapping("/finance/{id}/pay")
    public MaisPortalService.FinanceDto payFee(@PathVariable Long id) {
        return portalService.payFee(id);
    }

    @GetMapping("/announcements")
    public List<MaisPortalService.AnnouncementDto> getAnnouncements() {
        return portalService.getAnnouncements();
    }

    @PostMapping("/announcements")
    @ResponseStatus(HttpStatus.CREATED)
    public MaisPortalService.AnnouncementDto createAnnouncement(@RequestBody MaisPortalService.CreateAnnouncementRequest request) {
        return portalService.createAnnouncement(request);
    }

    @GetMapping("/requests")
    public List<MaisPortalService.StudentRequestDto> getStudentRequests(@RequestParam(required = false) Long studentId) {
        return portalService.getStudentRequests(studentId);
    }

    @PostMapping("/requests")
    @ResponseStatus(HttpStatus.CREATED)
    public MaisPortalService.StudentRequestDto submitStudentRequest(@RequestBody MaisPortalService.CreateStudentRequest request) {
        return portalService.submitStudentRequest(request);
    }

    @PostMapping("/requests/{id}/decision")
    public MaisPortalService.StudentRequestDto decideStudentRequest(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return portalService.decideStudentRequest(
                id,
                body.getOrDefault("status", "SCHVALENA"),
                body.get("registrarComment"),
                body.get("decidedBy"));
    }
}
