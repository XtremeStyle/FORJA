package dev.forja.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Test;

class AccountMailDeliveryTest {
    @Test
    void buildsTransactionalMessagesWithTheOriginalLinkAndCorrectExpiry() {
        String link = "https://forja.example/account/index.html?mode=reset#token=example";
        var reset = AccountMailDelivery.resendMessage("FORJA <robot@forja.example>", "pilot@example.invalid", "reset", link);
        assertEquals(List.of("pilot@example.invalid"), reset.get("to"));
        assertEquals("Restablecer contraseña · FORJA", reset.get("subject"));
        assertTrue(reset.get("text").toString().contains("15 minutos"));
        assertTrue(reset.get("text").toString().contains(link));

        var verify = AccountMailDelivery.resendMessage("robot@forja.example", "pilot@example.invalid", "verify", link);
        assertEquals("Confirmar correo · FORJA", verify.get("subject"));
        assertTrue(verify.get("text").toString().contains("una hora"));
    }
}
