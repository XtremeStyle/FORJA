package dev.forja.http;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController
public class HealthController {@GetMapping("/api/health") public Map<String,String> health(){return Map.of("status","up","adapter","spring-postgresql","version","0.13.0");}}
