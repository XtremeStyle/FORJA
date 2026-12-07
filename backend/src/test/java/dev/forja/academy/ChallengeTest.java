package dev.forja.academy;
import dev.forja.auth.AuthException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class ChallengeTest {
 @Test void validatesSolution(){assertTrue(Challenge.of("first").completes("R,F,F,L,F,F,F"));}
 @Test void collision(){assertFalse(Challenge.of("first").completes("F,F,F"));}
 @Test void rejectsArbitraryCode(){assertThrows(AuthException.class,()->Challenge.of("first").completes("eval"));}
 @Test void rejectsOversizedSequence(){assertThrows(AuthException.class,()->Challenge.of("first").completes("F,".repeat(13)+"F"));}
 @Test void verifiesLoopAndSensor(){assertTrue(Challenge.of("cycles").completes("B3,F,E,B3,F,E,R,B3,F,E"));assertTrue(Challenge.of("sensor").completes("B3,C,E,B3,C,E"));}
 @Test void rejectsUnbalancedLoopAndOversizedExpansion(){assertThrows(AuthException.class,()->Challenge.of("cycles").completes("B3,F"));assertThrows(AuthException.class,()->Challenge.of("sensor").completes("B3,B3,"+"F,".repeat(8)+"E,E"));}
 @Test void verifiesConditionalObjective(){assertFalse(Challenge.of("sensor").completes("F,F,R,F,F,F"));}
 @Test void relayRequiresTheOrderedBeaconsAndARealCycle(){assertTrue(Challenge.of("relay").completes("B2,F,E,R,B3,F,E,L,B3,F,E,F"));assertFalse(Challenge.of("relay").completes("F,F,R,F,F,F,L,F,F,F,F"));assertFalse(Challenge.of("relay").completes("R,B3,F,E,L,B2,F,E,B3,F,E,F"));}
}
