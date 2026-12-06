package dev.forja.workshop;
import dev.forja.auth.AuthException;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
class ModuleSelectionTest {
    @Test void basicIsAvailable(){var v=new ModuleSelection("1","agile","reserve");assertEquals(v,ModuleSelection.validate(v,List.of()));}
    @Test void rejectsLocked(){assertEquals(409,assertThrows(AuthException.class,()->ModuleSelection.validate(new ModuleSelection("1","sprint","standard"),List.of())).status());}
    @Test void allowsVerifiedUnlock(){var v=new ModuleSelection("1","sprint","reserve");assertEquals(v,ModuleSelection.validate(v,List.of("navigator")));}
    @Test void budgetAlwaysApplies(){assertEquals(400,assertThrows(AuthException.class,()->ModuleSelection.validate(new ModuleSelection("1","sprint","fortress"),List.of("navigator","graduate"))).status());}
    @Test void categoryAndSlotAreValidated(){assertThrows(AuthException.class,()->ModuleSelection.validate(new ModuleSelection("1","fortress","standard"),List.of()));assertThrows(AuthException.class,()->ModuleSelection.validate(new ModuleSelection("6","standard","standard"),List.of()));}
}
