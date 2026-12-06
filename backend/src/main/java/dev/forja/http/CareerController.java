package dev.forja.http;
import dev.forja.career.CareerService;
import dev.forja.auth.AuthException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/career")
public class CareerController {
    public record ClaimInput(String mission){}
    private final CareerService service; private final SessionCookies cookies;
    public CareerController(CareerService service,SessionCookies cookies){this.service=service;this.cookies=cookies;}
    @GetMapping public CareerService.Career get(HttpServletRequest req){return service.get(cookies.read(req));}
    @PostMapping("/claim") public CareerService.Claim claim(@RequestBody ClaimInput input,HttpServletRequest req){if(input==null)throw AuthException.invalid("Misión requerida.");return service.claim(cookies.read(req),input.mission());}
}
