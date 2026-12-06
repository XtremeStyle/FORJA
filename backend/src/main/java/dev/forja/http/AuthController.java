package dev.forja.http;

import dev.forja.auth.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public record Registration(String handle,String email,String password){}
    public record Credentials(String identifier,String password){}
    private final AuthService service;private final SessionCookies cookies;private final AttemptLimiter limiter;
    public AuthController(AuthService service,SessionCookies cookies,AttemptLimiter limiter){this.service=service;this.cookies=cookies;this.limiter=limiter;}
    @PostMapping("/register") public ResponseEntity<Pilot> register(@RequestBody Registration input,HttpServletRequest req){limiter.check("register:"+req.getRemoteAddr());return ResponseEntity.status(201).cacheControl(CacheControl.noStore()).body(service.register(input.handle(),input.email(),input.password()));}
    @PostMapping("/login") public ResponseEntity<Pilot> login(@RequestBody Credentials input,HttpServletRequest req){limiter.check("login:"+req.getRemoteAddr());limiter.check("identity:"+Rules.normalized(input.identifier()).substring(0,Math.min(Rules.normalized(input.identifier()).length(),254)));var login=service.login(input.identifier(),input.password(),cookies.read(req));return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header(HttpHeaders.SET_COOKIE,cookies.issue(login.token()).toString()).body(login.pilot());}
    @GetMapping("/me") public ResponseEntity<Pilot> me(HttpServletRequest req){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.me(cookies.read(req)));}
    @PostMapping("/logout") public ResponseEntity<Void> logout(HttpServletRequest req){service.logout(cookies.read(req));return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).header(HttpHeaders.SET_COOKIE,cookies.clear().toString()).build();}
}
