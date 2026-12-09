package dev.forja.http;

import dev.forja.auth.AccountLinkService;
import dev.forja.auth.AttemptLimiter;
import dev.forja.auth.Pilot;
import dev.forja.auth.Rules;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/account")
public class AccountLinkController {
    public record Recovery(String email) {}
    public record Change(String token, String password) {}
    public record Confirmation(String token) {}

    private final AccountLinkService accounts;
    private final AttemptLimiter limit;

    public AccountLinkController(AccountLinkService accounts, Clock clock) {
        this.accounts = accounts;
        this.limit = new AttemptLimiter(clock, 6, 900_000);
    }

    @PostMapping("/request-reset")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void requestReset(@RequestBody Recovery input, HttpServletRequest request) {
        limit.check("reset:" + request.getRemoteAddr());
        String email = Rules.normalized(input.email());
        if (email.length() <= 254) {
            limit.check("email:" + email);
            accounts.requestReset(email);
        }
    }

    @PostMapping("/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@RequestBody Change input, HttpServletRequest request) {
        limit.check("redeem:" + request.getRemoteAddr());
        accounts.reset(input.token(), input.password());
    }

    @PostMapping("/request-verification")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void requestVerification(@AuthenticationPrincipal Pilot pilot) {
        limit.check("verification:" + pilot.id());
        accounts.requestVerification(pilot);
    }

    @PostMapping("/verify")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verify(@RequestBody Confirmation input, HttpServletRequest request) {
        limit.check("verification-link:" + request.getRemoteAddr());
        accounts.verify(input.token());
    }
}
