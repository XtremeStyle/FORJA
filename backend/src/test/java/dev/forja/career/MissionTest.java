package dev.forja.career;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class MissionTest {
    @Test void eligibilityRequiresSpecificCompletion(){assertFalse(Mission.FIRST.eligible(List.of("route","precision")));assertTrue(Mission.FIRST.eligible(List.of("first")));}
    @Test void graduationRequiresAll(){assertFalse(Mission.GRADUATE.eligible(List.of("first","route")));assertTrue(Mission.GRADUATE.eligible(List.of("first","route","precision")));}
    @Test void unknownMissionRejected(){assertThrows(dev.forja.auth.AuthException.class,()->Mission.of("unknown"));}
}
