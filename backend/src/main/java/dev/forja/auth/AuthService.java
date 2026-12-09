package dev.forja.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/** Domain service: no dependency on HTTP, browser, framework or concrete database. */
public final class AuthService {
    public static final String DEMO_DOMAIN = "@demo.forja.invalid";
    public static final long SESSION_SECONDS = Duration.ofHours(12).toSeconds();
    public record Login(Pilot pilot, String token) {}
    private final AuthStore store;
    private final PasswordHasher passwords;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();
    private final String dummyHash;
    public AuthService(AuthStore store, PasswordHasher passwords, Clock clock) {
        this.store=store;this.passwords=passwords;this.clock=clock;this.dummyHash=passwords.hash(UUID.randomUUID().toString());
    }
    public Pilot register(String handle,String email,String password) {
        if (Rules.normalized(email).endsWith(DEMO_DOMAIN)) throw AuthException.invalid("Introduce un correo propio.");
        if (Rules.normalized(handle).matches("forja-demo-[1-4]")) throw AuthException.invalid("Escoge otro indicativo.");
        return create(handle, email, password);
    }
    public Pilot registerDemo(String handle, String password) {
        return create(handle, Rules.normalized(handle) + DEMO_DOMAIN, password);
    }
    private Pilot create(String handle, String email, String password) {
        String validHandle=Rules.handle(handle), validEmail=Rules.email(email), validPassword=Rules.password(password);
        Pilot pilot=new Pilot(UUID.randomUUID().toString(),validHandle,validEmail,clock.millis());
        store.insert(new AuthStore.Credential(pilot,passwords.hash(validPassword)));
        return pilot;
    }
    public Login login(String identifier,String password,String previousToken) {
        return login(identifier, password, previousToken, identity -> {});
    }
    public Login login(String identifier,String password,String previousToken,
                       java.util.function.Consumer<String> beforePasswordCheck) {
        String key=Rules.normalized(identifier);
        if(key.isBlank()||key.length()>254||password==null||password.length()>128) throw AuthException.unauthorized();
        var credential=store.byIdentifier(key);
        beforePasswordCheck.accept(credential.map(account -> account.pilot().id()).orElse(key));
        boolean valid=passwords.matches(password,credential.map(AuthStore.Credential::passwordHash).orElse(dummyHash));
        if(!valid||credential.isEmpty()) throw AuthException.unauthorized();
        byte[] bytes=new byte[32];random.nextBytes(bytes);String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Pilot pilot=credential.get().pilot();long now=clock.millis();
        boolean created = store.rotateSession(validToken(previousToken)?tokenHash(previousToken):null,
            tokenHash(token),pilot.id(),credential.orElseThrow().passwordHash(),now+SESSION_SECONDS*1000,now);
        if (!created) throw AuthException.unauthorized();
        return new Login(pilot,token);
    }
    public Pilot me(String token) { if(!validToken(token))throw AuthException.unauthorized();return store.bySession(tokenHash(token),clock.millis()).orElseThrow(AuthException::unauthorized); }
    public void logout(String token) { if(validToken(token))store.revokeSession(tokenHash(token)); }
    private static boolean validToken(String token) { return token!=null&&token.matches("[A-Za-z0-9_-]{43}"); }
    static String tokenHash(String token) { try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII)));}catch(Exception e){throw new IllegalStateException(e);} }
}
