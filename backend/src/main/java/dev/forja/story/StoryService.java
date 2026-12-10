package dev.forja.story;

import dev.forja.auth.AuthException;
import dev.forja.auth.AuthService;
import dev.forja.auth.Pilot;

/** Personal story checkpoints never affect XP, equipment or competitive results. */
public final class StoryService {
    public static final int CHAPTERS = 6;

    private final AuthService auth;
    private final JdbcStoryStore store;

    public StoryService(AuthService auth, JdbcStoryStore store) {
        this.auth = auth;
        this.store = store;
    }

    public StoryProgress get(String token) {
        Pilot pilot = auth.me(token);
        return new StoryProgress(pilot.id(), store.completed(pilot.id()), fullReview(pilot));
    }

    public StoryProgress record(String token, String expectedPilot, String chapter) {
        Pilot pilot = auth.me(token);
        if (!pilot.id().equals(expectedPilot)) {
            throw new AuthException(409, "STORY_SESSION_CHANGED", "La sesión cambió. Vuelve a abrir la campaña.");
        }
        if (chapter == null || chapter.length() != 1 || chapter.charAt(0) < '1' || chapter.charAt(0) > '0' + CHAPTERS) {
            throw new AuthException(400, "STORY_INVALID_CHAPTER", "Capítulo inválido.");
        }
        return new StoryProgress(pilot.id(), store.record(pilot.id(), chapter.charAt(0) - '0'), fullReview(pilot));
    }
    private static boolean fullReview(Pilot pilot) {
        return ("forja-demo-4" + AuthService.DEMO_DOMAIN).equals(pilot.email());
    }
}
