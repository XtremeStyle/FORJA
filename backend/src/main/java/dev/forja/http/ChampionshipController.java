package dev.forja.http;

import dev.forja.championship.ChampionshipService;
import dev.forja.auth.AuthException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/championship")
public class ChampionshipController {
    public record Submission(String challenge,String program) {}
    public record Visibility(String visible) {}
    private final ChampionshipService service;
    private final SessionCookies cookies;
    public ChampionshipController(ChampionshipService service,SessionCookies cookies){this.service=service;this.cookies=cookies;}
    @GetMapping("/leaderboard") public ChampionshipService.Leaderboard leaderboard(){return service.leaderboard();}
    @GetMapping("/me") public ChampionshipService.Profile profile(HttpServletRequest request){return service.get(cookies.read(request));}
    @PostMapping("/submit") public ChampionshipService.Result submit(@RequestBody Submission input,HttpServletRequest request){if(input==null)throw AuthException.invalid("Solicitud inválida.");return service.submit(cookies.read(request),input.challenge(),input.program());}
    @PostMapping("/visibility") public ChampionshipService.Profile visibility(@RequestBody Visibility input,HttpServletRequest request){if(input==null)throw AuthException.invalid("Solicitud inválida.");return service.visibility(cookies.read(request),input.visible());}
}
