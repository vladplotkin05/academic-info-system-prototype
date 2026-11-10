package sk.tuke.ais.modules.theses;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/theses")
@RequiredArgsConstructor
public class ThesisController {

    private final ThesisService thesisService;

    @GetMapping("/topics")
    public List<ThesisService.ThesisTopicDto> getTopics() {
        return thesisService.getTopics();
    }

    @PostMapping("/topics")
    @ResponseStatus(HttpStatus.CREATED)
    public ThesisService.ThesisTopicDto createTopic(@RequestBody ThesisService.CreateTopicRequest request) {
        return thesisService.createTopic(request);
    }

    @GetMapping
    public List<ThesisService.ThesisDto> getAllTheses() {
        return thesisService.getAllTheses();
    }

    @GetMapping("/student/{studentId}")
    public ThesisService.ThesisDto getStudentThesis(@PathVariable Long studentId) {
        return thesisService.getStudentThesis(studentId);
    }

    @PostMapping("/topics/{topicId}/assign")
    @ResponseStatus(HttpStatus.CREATED)
    public ThesisService.ThesisDto assignTopic(
            @PathVariable Long topicId,
            @RequestBody Map<String, Long> payload) {
        return thesisService.applyAndAssignTopic(topicId, payload.get("studentId"));
    }

    @PostMapping("/{thesisId}/submit")
    public ThesisService.ThesisDto submitWork(
            @PathVariable Long thesisId,
            @RequestBody ThesisService.SubmitThesisRequest request) {
        return thesisService.submitThesisWork(thesisId, request);
    }

    @PostMapping("/{thesisId}/reviews")
    public ThesisService.ThesisDto submitReview(
            @PathVariable Long thesisId,
            @RequestBody ThesisService.SubmitReviewRequest request) {
        return thesisService.submitReview(thesisId, request);
    }

    @PostMapping("/{thesisId}/defense")
    public ThesisService.ThesisDto evaluateDefense(
            @PathVariable Long thesisId,
            @RequestBody ThesisService.DefenseEvaluationRequest request) {
        return thesisService.evaluateDefense(thesisId, request);
    }
}
