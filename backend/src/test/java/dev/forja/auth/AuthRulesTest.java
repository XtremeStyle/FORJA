package dev.forja.auth;
import org.junit.jupiter.api.Test;
import java.time.Clock;
import static org.junit.jupiter.api.Assertions.*;
class AuthRulesTest {
    @Test void handlesAndEmails(){assertEquals("Pilot_1",Rules.handle(" Pilot_1 "));assertEquals("one@example.com",Rules.email("ONE@EXAMPLE.COM"));assertThrows(AuthException.class,()->Rules.handle("<script>"));assertThrows(AuthException.class,()->Rules.email("bad"));}
    @Test void passwordPolicy(){assertThrows(AuthException.class,()->Rules.password("too-short"));assertEquals("correct horse battery",Rules.password("correct horse battery"));}
    @Test void saltAndVerification(){var h=new PasswordHasher();var a=h.hash("correct horse battery");assertNotEquals(a,h.hash("correct horse battery"));assertTrue(h.matches("correct horse battery",a));assertFalse(h.matches("wrong password",a));}
    @Test void limiter(){var l=new AttemptLimiter(Clock.systemUTC(),1,60_000);l.check("a");assertEquals(429,assertThrows(AuthException.class,()->l.check("a")).status());l.check("b");}
}
