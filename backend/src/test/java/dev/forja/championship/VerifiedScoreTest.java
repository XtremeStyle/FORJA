package dev.forja.championship;
import dev.forja.academy.Challenge;
import dev.forja.auth.AuthException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class VerifiedScoreTest {
    @Test void countsExpandedStepsOnlyOnValidGoal(){assertEquals(7,Challenge.of("first").verifiedSteps("R,F,F,L,F,F,F").orElseThrow());assertEquals(6,Challenge.of("sensor").verifiedSteps("B3,C,E,B3,C,E").orElseThrow());assertEquals(11,Challenge.of("relay").verifiedSteps("B2,F,E,R,B3,F,E,L,B3,F,E,F").orElseThrow());assertTrue(Challenge.of("first").verifiedSteps("F,F,F").isEmpty());}
    @Test void rejectsArbitraryTokens(){assertThrows(AuthException.class,()->Challenge.of("first").verifiedSteps("F,eval"));}
}
