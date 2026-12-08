package dev.forja.auth;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;

public final class AccountLinkService {
    public interface Delivery {
        boolean available();
        void send(String recipient, String purpose, String token);
    }

    private final AuthStore accounts;
    private final AuthService auth;
    private final AccountLinkStore links;
    private final Delivery delivery;
    private final PasswordHasher passwords = new PasswordHasher();
    private final SecureRandom random = new SecureRandom();
    private final Clock clock;

    public AccountLinkService(AuthStore accounts, AuthService auth, AccountLinkStore links, Delivery delivery, Clock clock) {
        this.accounts = accounts;
        this.auth = auth;
        this.links = links;
        this.delivery = delivery;
        this.clock = clock;
    }

    public void requestReset(String email) {
        requireDelivery();
        String normalized = Rules.normalized(email);
        if (normalized.isBlank() || normalized.length() > 254) return;
        accounts.byIdentifier(normalized).map(AuthStore.Credential::pilot)
            .filter(pilot -> Rules.normalized(pilot.email()).equals(normalized))
            .ifPresent(pilot -> issue(pilot, "reset", 15 * 60_000));
    }

    public void requestVerification(String session) {
        requireDelivery();
        issue(auth.me(session), "verify", 60 * 60_000);
    }

    public void reset(String token, String password) {
        String hash = hash(token);
        links.apply(hash, "reset", clock.millis(), passwords.hash(Rules.password(password)));
    }

    public void verify(String token) {
        links.apply(hash(token), "verify", clock.millis(), null);
    }

    private void requireDelivery() {
        if (!delivery.available()) throw new AuthException(503, "MAIL_UNAVAILABLE", "El envío de enlaces aún no está configurado.");
    }

    private void issue(Pilot pilot, String purpose, long duration) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        links.issue(pilot.id(), purpose, hash(token), clock.millis() + duration);
        delivery.send(pilot.email(), purpose, token);
    }

    private static String hash(String token) {
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) {
            throw AuthException.invalid("El enlace venció, ya se usó o no es válido.");
        }
        return AuthService.tokenHash(token);
    }
}
