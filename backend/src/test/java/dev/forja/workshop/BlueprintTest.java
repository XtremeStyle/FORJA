package dev.forja.workshop;
import dev.forja.auth.AuthException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class BlueprintTest {
 @Test void normalizesName(){assertEquals(new Blueprint("1","Águila Azul","atlas","ocean"),Blueprint.validate(new Blueprint("1"," A\u0301guila Azul ","atlas","ocean")));}
 @Test void rejectsInvalidSlot(){assertThrows(AuthException.class,()->Blueprint.validate(new Blueprint("6","Atlas One","atlas","factory")));}
 @Test void rejectsInjectedName(){assertThrows(AuthException.class,()->Blueprint.validate(new Blueprint("1","<script>","atlas","factory")));}
 @Test void rejectsUnlistedOptions(){assertThrows(AuthException.class,()->Blueprint.validate(new Blueprint("1","Atlas One","bad","factory")));assertThrows(AuthException.class,()->Blueprint.validate(new Blueprint("1","Atlas One","atlas","#ffffff")));}
}
