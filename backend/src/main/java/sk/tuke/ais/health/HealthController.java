package sk.tuke.ais.health;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class HealthController {

    private final DatabaseHealthService databaseHealthService;

    public HealthController(DatabaseHealthService databaseHealthService) {
        this.databaseHealthService = databaseHealthService;
    }

    /**
     * Readiness probe: vracia 200 OK len vtedy, ak aplikačný kontext beží
     * AJ ak je funkčné spojenie s databázou. Ak je DB nedostupná,
     * vráti 503, aby orchestrátor (load balancer, Kubernetes) nesmeroval
     * prevádzku na túto inštanciu.
     */
    @GetMapping("/health/ready")
    public ResponseEntity<Map<String, Object>> ready() {
        boolean dbReachable = databaseHealthService.isDatabaseReachable();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", dbReachable ? "UP" : "DOWN");
        body.put("timestamp", Instant.now().toString());

        Map<String, String> components = new LinkedHashMap<>();
        components.put("application", "UP");
        components.put("database", dbReachable ? "UP" : "DOWN");
        body.put("components", components);

        HttpStatus status = dbReachable ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
        return new ResponseEntity<>(body, status);
    }
}
