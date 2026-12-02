package sk.tuke.ais.modules.portal;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import sk.tuke.ais.security.AisAuthorizationService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/portal")
@RequiredArgsConstructor
public class MaisPortalController {

    private final MaisPortalService portalService;
    private final AisAuthorizationService aisAuth;

    @GetMapping("/dormitories")
    @PreAuthorize("#studentId == null or @aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<MaisPortalService.DormitoryDto> getDormitories(
            @RequestParam(required = false) Long studentId,
            Authentication authentication) {
        Long scopedStudentId = aisAuth.isStaff(authentication)
                ? studentId
                : aisAuth.currentStudentId(authentication);
        return portalService.getDormitoryApplications(scopedStudentId);
    }

    @PostMapping("/dormitories")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #request.studentId())")
    public MaisPortalService.DormitoryDto applyDormitory(@RequestBody MaisPortalService.CreateDormitoryRequest request) {
        return portalService.submitDormitoryApplication(request);
    }

    @PostMapping("/dormitories/{id}/decision")
    @PreAuthorize("hasAnyRole('REGISTRAR', 'ADMIN')")
    public MaisPortalService.DormitoryDto decideDormitory(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return portalService.decideDormitory(id, body.getOrDefault("status", "PRIDELENE"), body.get("assignedRoom"));
    }

    @GetMapping("/surveys")
    @PreAuthorize("#studentId == null or @aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<MaisPortalService.SurveyDto> getSurveys(
            @RequestParam(required = false) Long studentId,
            Authentication authentication) {
        Long scopedStudentId = aisAuth.isStaff(authentication)
                ? studentId
                : aisAuth.currentStudentId(authentication);
        return portalService.getSurveys(scopedStudentId);
    }

    @PostMapping("/surveys")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #request.studentId())")
    public MaisPortalService.SurveyDto submitSurvey(@RequestBody MaisPortalService.CreateSurveyRequest request) {
        return portalService.submitSurvey(request);
    }

    @GetMapping("/finance")
    @PreAuthorize("#studentId == null or @aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<MaisPortalService.FinanceDto> getFinance(
            @RequestParam(required = false) Long studentId,
            Authentication authentication) {
        Long scopedStudentId = aisAuth.isStaff(authentication)
                ? studentId
                : aisAuth.currentStudentId(authentication);
        return portalService.getFinanceRecords(scopedStudentId);
    }

    @PostMapping("/finance/{id}/pay")
    @PreAuthorize("@aisAuth.canPayFinance(authentication, #id)")
    public MaisPortalService.FinanceDto payFee(@PathVariable Long id) {
        return portalService.payFee(id);
    }

    @GetMapping("/announcements")
    public List<MaisPortalService.AnnouncementDto> getAnnouncements() {
        return portalService.getAnnouncements();
    }

    @PostMapping("/announcements")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('TEACHER', 'REGISTRAR', 'ADMIN')")
    public MaisPortalService.AnnouncementDto createAnnouncement(@RequestBody MaisPortalService.CreateAnnouncementRequest request) {
        return portalService.createAnnouncement(request);
    }

    @GetMapping("/requests")
    @PreAuthorize("#studentId == null or @aisAuth.isSelfOrStaff(authentication, #studentId)")
    public List<MaisPortalService.StudentRequestDto> getStudentRequests(
            @RequestParam(required = false) Long studentId,
            Authentication authentication) {
        Long scopedStudentId = aisAuth.isStaff(authentication)
                ? studentId
                : aisAuth.currentStudentId(authentication);
        return portalService.getStudentRequests(scopedStudentId);
    }

    @PostMapping("/requests")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@aisAuth.isSelfOrStaff(authentication, #request.studentId())")
    public MaisPortalService.StudentRequestDto submitStudentRequest(@RequestBody MaisPortalService.CreateStudentRequest request) {
        return portalService.submitStudentRequest(request);
    }

    @PostMapping("/requests/{id}/decision")
    @PreAuthorize("hasAnyRole('REGISTRAR', 'ADMIN')")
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
