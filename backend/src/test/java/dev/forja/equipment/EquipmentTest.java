package dev.forja.equipment;

import dev.forja.auth.AuthException;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class EquipmentTest {
    @Test void defaultEquipmentIsAlwaysUnlocked() {
        assertTrue(Equipment.STANDARD.unlocked(List.of()));
        assertTrue(Equipment.NONE.unlocked(List.of()));
    }

    @Test void unlocksRequireMatchingCareerClaim() {
        assertFalse(Equipment.CADET.unlocked(List.of("navigator")));
        assertTrue(Equipment.CADET.unlocked(List.of("first_signal")));
        assertTrue(Equipment.FORGED.unlocked(List.of("graduate")));
    }

    @Test void slotsAreNotInterchangeable() {
        assertEquals(Equipment.CADET, Equipment.of("cadet", "plate"));
        assertThrows(AuthException.class, () -> Equipment.of("cadet", "signature"));
        assertThrows(AuthException.class, () -> Equipment.of("unknown", "plate"));
    }
}
