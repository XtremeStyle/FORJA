package dev.forja.http;

import dev.forja.online.DuelService;
import dev.forja.auth.Pilot;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import java.util.Locale;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/duel")
public class DuelController {
    public record Invitation(String code) {}

    private final DuelService duels;

    public DuelController(DuelService duels) {
        this.duels = duels;
    }

    @PostMapping("/create")
    public DuelService.Seat create(@AuthenticationPrincipal Pilot pilot) {
        return duels.create(pilot.id());
    }

    @PostMapping("/join")
    public DuelService.Seat join(@AuthenticationPrincipal Pilot pilot, @RequestBody Invitation invitation) {
        var code = invitation.code() == null ? "" : invitation.code().strip().toUpperCase(Locale.ROOT);
        return duels.join(pilot.id(), code);
    }
}
