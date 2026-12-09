package dev.forja.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import org.junit.jupiter.api.Test;

class DeploymentSettingsTest {
    @Test
    void productionAcceptsOnlyBareHttpsOriginsAndRetainsTheCanonicalOrigin() {
        var settings = new DeploymentSettings(
            "https://forja.example, https://preview.example:8443, https://forja.example", true, true, false, false);
        assertEquals("https://forja.example", settings.primaryOrigin());
        assertEquals(List.of("https://forja.example", "https://preview.example:8443"), settings.origins());

        for (String invalid : List.of("", "http://forja.example", "https://forja.example/", "https://forja.example:0",
                "https://user@forja.example", "https://forja.example?x=1", "https://forja.example#x")) {
            assertThrows(IllegalArgumentException.class,
                () -> new DeploymentSettings(invalid, true, true, false, false), invalid);
        }
    }

    @Test
    void productionRequiresSecureCookiesAndDisablesBothApiDocumentationSurfaces() {
        String origin = "https://forja.example";
        assertThrows(IllegalArgumentException.class, () -> new DeploymentSettings(origin, true, false, false, false));
        assertThrows(IllegalArgumentException.class, () -> new DeploymentSettings(origin, true, true, true, false));
        assertThrows(IllegalArgumentException.class, () -> new DeploymentSettings(origin, true, true, false, true));
        assertEquals("http://localhost:4200",
            new DeploymentSettings("http://localhost:4200", false, false, true, true).primaryOrigin());
    }
}
