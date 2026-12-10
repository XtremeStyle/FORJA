package dev.forja.http;

import dev.forja.auth.AttemptLimiter;
import dev.forja.auth.AuthService;
import dev.forja.auth.Pilot;
import dev.forja.auth.Rules;
import dev.forja.auth.AuthException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public record Registration(String handle, String email, String password) {}
    public record Credentials(String identifier, String password) {}

    private final AuthService service;
    private final SessionCookies cookies;
    private final AttemptLimiter limiter;

    public AuthController(AuthService service, SessionCookies cookies, AttemptLimiter limiter) {
        this.service = service;
        this.cookies = cookies;
        this.limiter = limiter;
    }

    @PostMapping("/register")
    public ResponseEntity<Pilot> register(@RequestBody Registration input, HttpServletRequest request) {
        limiter.check("register:" + request.getRemoteAddr());
        if (input == null) throw AuthException.invalid("Datos de registro requeridos.");
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(service.register(input.handle(), input.email(), input.password()));
    }

    @PostMapping("/login")
    public ResponseEntity<Pilot> login(@RequestBody Credentials input, HttpServletRequest request) {
        limiter.check("login:" + request.getRemoteAddr());
        if (input == null) throw AuthException.invalid("Credenciales requeridas.");
        var login = service.login(Rules.email(input.identifier()), input.password(), cookies.read(request),
                identity -> limiter.check("identity:" + identity));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE, cookies.issue(login.token()).toString())
                .body(login.pilot());
    }

    @GetMapping("/me")
    public ResponseEntity<Pilot> me(@AuthenticationPrincipal Pilot pilot) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(pilot);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        service.logout(cookies.read(request));
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE, cookies.clear().toString()).build();
    }
}
