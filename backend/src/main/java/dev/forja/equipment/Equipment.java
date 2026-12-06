package dev.forja.equipment;

import dev.forja.auth.AuthException;
import java.util.List;

/** Cosmetic pilot identity. Unlocks derive from immutable career claims. */
public enum Equipment {
    STANDARD("standard", "plate", "De fábrica", "", "#aeb8c0"),
    CADET("cadet", "plate", "Cadete", "first_signal", "#e8a16c"),
    NAVIGATOR("navigator", "plate", "Navegante", "navigator", "#77c9bf"),
    ELITE("elite", "plate", "Élite", "graduate", "#d8b872"),
    NONE("none", "signature", "Clásica", "", "#aeb8c0"),
    PRECISION("precision", "signature", "Precisión", "precision", "#b1a0df"),
    FORGED("forged", "signature", "Forjada", "graduate", "#e8a16c");

    public final String id, slot, label, mission, color;
    Equipment(String id, String slot, String label, String mission, String color) {
        this.id=id; this.slot=slot; this.label=label; this.mission=mission; this.color=color;
    }
    public boolean unlocked(List<String> claims) { return mission.isEmpty() || claims.contains(mission); }
    public static Equipment of(String id, String slot) {
        for (Equipment item:values()) if (item.id.equals(id) && item.slot.equals(slot)) return item;
        throw AuthException.invalid("Equipamiento o categoría inválida.");
    }
}
