package sk.tuke.ais.modules.portal;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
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
    @PreAuthorize("#studentId == null or @aisAuth.isSelfOrDormStaff(authentication, #studentId)")
    public List<MaisPortalService.DormitoryDto> getDormitories(
            @RequestParam(required = false) Long studentId,
            Authentication authentication) {
        Long scopedStudentId = aisAuth.isDormStaff(authentication)
                ? studentId
                : aisAuth.currentStudentId(authentication);
        return portalService.getDormitoryApplications(scopedStudentId);
    }

    @GetMapping("/dormitories/occupancy")
    public Map<String, Long> getRoomOccupancy() {
        return portalService.getRoomOccupancy();
    }

    @PostMapping("/dormitories")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("@aisAuth.isSelfOrDormStaff(authentication, #request.studentId())")
    public MaisPortalService.DormitoryDto applyDormitory(@RequestBody MaisPortalService.CreateDormitoryRequest request) {
        return portalService.submitDormitoryApplication(request);
    }

    @PostMapping("/dormitories/{id}/decision")
    @PreAuthorize("hasAnyRole('UBYTOVACKA', 'ADMIN')")
    public MaisPortalService.DormitoryDto decideDormitory(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return portalService.decideDormitory(id, body.getOrDefault("status", "PRIDELENE"), body.get("assignedRoom"));
    }

    /** Evidencia ubytovaného študenta (funkcia v ŠD, disciplinárny záznam, pokuty) — iba ubytovačka a admin. */
    @PatchMapping("/dormitories/{id}/resident")
    @PreAuthorize("hasAnyRole('UBYTOVACKA', 'ADMIN')")
    public MaisPortalService.DormitoryDto updateResident(
            @PathVariable Long id,
            @Valid @RequestBody ResidentUpdateRequest request,
            Authentication authentication) {
        String actor = authentication.getPrincipal() instanceof sk.tuke.ais.security.AisUserPrincipal p
                ? p.personalNumber() : "UBYTOVACKA";
        return portalService.updateResidentRecord(id, request.orgRole(), request.disciplinaryStatus(),
                request.addFineEur(), Boolean.TRUE.equals(request.clearFine()), request.fineReason(), actor);
    }

    public record ResidentUpdateRequest(
            @Pattern(regexp = "NONE|STUD_RADA|STUD_POLICIA|PC_KLUB|BEST_IAESTE", message = "Neznáma funkcia v ŠD.")
            String orgRole,
            @Pattern(regexp = "CLEAN|PRIPOMENUTIE|NAPOMENUTIE_DOGANA|PODMIENECNE_VYLUCENIE", message = "Neznámy disciplinárny záznam.")
            String disciplinaryStatus,
            @jakarta.validation.constraints.DecimalMin(value = "0.01", message = "Pokuta musí byť kladná.")
            @jakarta.validation.constraints.DecimalMax(value = "500.00", message = "Jednorazová pokuta môže byť najviac 500 EUR.")
            java.math.BigDecimal addFineEur,
            Boolean clearFine,
            @jakarta.validation.constraints.Size(max = 255, message = "Dôvod pokuty môže mať najviac 255 znakov.")
            String fineReason) {}

    @PutMapping("/profile")
    public void updateOwnProfile(@Valid @RequestBody ContactProfileRequest request, Authentication authentication) {
        Long studentId = aisAuth.currentStudentId(authentication);
        if (studentId == null) throw new org.springframework.security.access.AccessDeniedException("Študentský profil nie je dostupný.");
        portalService.updateContactProfile(studentId, request.phone(), request.email(), request.iban());
    }

    @GetMapping("/profile")
    public MaisPortalService.ContactProfileDto getOwnProfile(Authentication authentication) {
        Long studentId = aisAuth.currentStudentId(authentication);
        if (studentId == null) throw new org.springframework.security.access.AccessDeniedException("Študentský profil nie je dostupný.");
        return portalService.getContactProfile(studentId);
    }

    public record ContactProfileRequest(
            @NotBlank(message = "Telefónne číslo je povinné.")
            @Pattern(regexp = PHONE_REGEX, message = "Telefónne číslo musí byť v medzinárodnom formáte, napr. +421 905 123 456 (iba číslice, +, medzery a -).")
            String phone,
            @Email(message = "Súkromný e-mail nemá platný formát.") String email,
            @NotBlank(message = "IBAN je povinný.")
            @Pattern(regexp = IBAN_REGEX, message = "IBAN nemá platný formát (SK + 22 číslic, resp. 2 písmená krajiny, 2 číslice a 11–30 znakov A–Z/0–9, bez medzier).")
            String iban) {}

    /** +, kód krajiny a 9–15 číslic; medzi číslicami je povolená jedna medzera alebo pomlčka. */
    public static final String PHONE_REGEX = "^\\+[1-9](?:[ -]?[0-9]){8,14}$";
    /** Slovenský IBAN SK + 22 číslic, inak všeobecný formát IBAN; iba veľké písmená, bez medzier. */
    public static final String IBAN_REGEX = "^(?:SK[0-9]{22}|(?!SK)[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30})$";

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
    @PreAuthorize("hasAnyRole('TEACHER', 'REGISTRAR', 'UBYTOVACKA', 'ADMIN')")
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
