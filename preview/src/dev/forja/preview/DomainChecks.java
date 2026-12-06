package dev.forja.preview;

import dev.forja.auth.*;
import java.nio.file.*;
import java.time.*;
import java.sql.*;
import java.util.*;

public final class DomainChecks {
    private static int passed;
    private static void check(boolean condition,String name){if(!condition)throw new AssertionError(name);System.out.println("PASS "+(++passed)+" | "+name);}
    private static void rejects(int status,Runnable action,String name){try{action.run();throw new AssertionError("Expected rejection: "+name);}catch(AuthException e){check(e.status()==status,name);}}
    private static final class MutableClock extends Clock {long millis=1_800_000_000_000L;public ZoneId getZone(){return ZoneOffset.UTC;}public Clock withZone(ZoneId z){return this;}public Instant instant(){return Instant.ofEpochMilli(millis);}public long millis(){return millis;}}
    public static void main(String[] args)throws Exception {
        PasswordHasher h=new PasswordHasher();String a=h.hash("Password-demo-01"),b=h.hash("Password-demo-01");check(!a.equals(b),"unique password salts");check(h.matches("Password-demo-01",a),"valid password verifier");check(!h.matches("Password-demo-02",a),"wrong password rejected");check(!h.matches("Password-demo-01","corrupt"),"malformed hash rejected");
        rejects(400,()->Rules.handle("<script>"),"invalid handle");rejects(400,()->Rules.email("bad-email"),"invalid email");rejects(400,()->Rules.password("short"),"minimum password length");check(Rules.email(" User@EXAMPLE.COM ").equals("user@example.com"),"email normalization");
        MutableClock clock=new MutableClock();var limit=new AttemptLimiter(clock,2,1000);limit.check("one");limit.check("one");rejects(429,()->limit.check("one"),"rate limit");clock.millis+=1001;limit.check("one");check(true,"rate limit resets");
        Path dir=Files.createTempDirectory("forja-test-");Path dbPath=dir.resolve("identity");Path schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String id;String token;
        try(LocalDatabase db=new LocalDatabase(dbPath,schema)){
            AuthService service=new AuthService(db.store,h,clock);Pilot p=service.register("Pilot_One","PILOT@example.com","Password-demo-01");id=p.id();check(p.email().equals("pilot@example.com"),"register SQL record");rejects(409,()->service.register("PILOT_ONE","other@example.com","Password-demo-01"),"case-insensitive unique handle");rejects(409,()->service.register("Other","PILOT@EXAMPLE.COM","Password-demo-01"),"unique email");rejects(401,()->service.login("pilot_one","bad",null),"wrong password denied");rejects(401,()->service.login("' OR 1=1 --","Password-demo-01",null),"SQL injection input denied");
            var login=service.login("PILOT@example.com","Password-demo-01",null);check(login.pilot().id().equals(id),"login by email");check(service.me(login.token()).id().equals(id),"session identifies owner");
            var next=service.login("pilot_one","Password-demo-01",login.token());rejects(401,()->service.me(login.token()),"session rotated");token=next.token();check(!token.equals(login.token()),"random session tokens");
            // Simulate an insert failure (foreign key violation) after old-token deletion.
            String oldHash=java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.US_ASCII)));
            try {db.store.rotateSession(oldHash,"a".repeat(64),"nonexistent",clock.millis()+10000,clock.millis());throw new AssertionError("rotation should fail");}
            catch(IllegalStateException expected){check(service.me(token).id().equals(id),"failed rotation preserves previous session atomically");}
            rejects(401,()->service.login("pilot_one","wrong",token),"failed login does not rotate existing session");
            check(service.me(token).id().equals(id),"existing session remains valid after wrong credentials");
            try(Connection c=DriverManager.getConnection(db.url,"sa","");Statement s=c.createStatement();ResultSet r=s.executeQuery("SELECT password_hash FROM pilots")){r.next();check(!r.getString(1).contains("Password-demo-01"),"password not persisted in plaintext");}
            try(Connection c=DriverManager.getConnection(db.url,"sa","");Statement s=c.createStatement();ResultSet r=s.executeQuery("SELECT token_hash FROM pilot_sessions")){r.next();check(!r.getString(1).equals(token)&&r.getString(1).length()==64,"only token hash persisted");}
        }
        try(LocalDatabase db=new LocalDatabase(dbPath,schema)){AuthService service=new AuthService(db.store,h,clock);check(service.me(token).id().equals(id),"identity and session survive database reopen");service.logout(token);rejects(401,()->service.me(token),"logout revokes session");var login=service.login("pilot_one","Password-demo-01",null);clock.millis+=AuthService.SESSION_SECONDS*1000+1;rejects(401,()->service.me(login.token()),"expired sessions denied");}
        try(var paths=Files.walk(dir)){paths.sorted(Comparator.reverseOrder()).forEach(p->{try{Files.deleteIfExists(p);}catch(Exception ignored){}});}System.out.println("TOTAL: "+passed+" checks passed");
    }
}
