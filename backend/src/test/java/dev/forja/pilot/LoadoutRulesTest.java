package dev.forja.pilot;
import dev.forja.auth.AuthException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class LoadoutRulesTest {
 @Test void validDefaults(){assertEquals(Loadout.DEFAULT,Loadout.validate(Loadout.DEFAULT));assertEquals(new Loadout("volt","neon","hard"),Loadout.validate(new Loadout("volt","neon","hard")));}
 @Test void invalidFields(){assertThrows(AuthException.class,()->Loadout.validate(null));assertThrows(AuthException.class,()->Loadout.validate(new Loadout(null,"neon","hard")));assertThrows(AuthException.class,()->Loadout.validate(new Loadout("atlas","unknown","hard")));assertThrows(AuthException.class,()->Loadout.validate(new Loadout("atlas","neon","admin")));}
}
