package dev.forja.http;

import java.util.Map;
import org.springframework.boot.availability.ApplicationAvailability;
import org.springframework.boot.availability.ReadinessState;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public final class HealthController {
    private final JdbcTemplate database;

    private final ApplicationAvailability availability;

    public HealthController(JdbcTemplate database, ApplicationAvailability availability) {
        this.database = database;
        this.availability = availability;
    }

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("status", "up", "adapter", "spring-postgresql", "version", "0.13.0");
    }

    @GetMapping("/api/ready")
    public ResponseEntity<Map<String, String>> ready() {
        if (availability.getReadinessState() != ReadinessState.ACCEPTING_TRAFFIC) {
            return ResponseEntity.status(503).body(Map.of("status", "starting"));
        }
        try {
            database.execute("SELECT 1");
            return ResponseEntity.ok(Map.of("status", "ready"));
        } catch (DataAccessException unavailable) {
            return ResponseEntity.status(503).body(Map.of("status", "unavailable"));
        }
    }
}
