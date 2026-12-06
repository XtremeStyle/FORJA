package dev.forja.http;
import dev.forja.academy.*;
import dev.forja.auth.AuthException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/academy")
public class AcademyController {
    public record Submission(String challenge,String program){}
    private final AcademyService service;private final SessionCookies cookies;
    public AcademyController(AcademyService service,SessionCookies cookies){this.service=service;this.cookies=cookies;}
    @GetMapping public AcademyService.Progress get(HttpServletRequest req){return service.get(cookies.read(req));}
    @PostMapping("/complete") public AcademyService.Result complete(@RequestBody Submission input,HttpServletRequest req){if(input==null)throw AuthException.invalid("Programa requerido.");return service.complete(cookies.read(req),input.challenge(),input.program());}
}
