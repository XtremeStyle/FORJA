package dev.forja.workshop;

import dev.forja.auth.AuthException;
import java.util.List;

/** Fictional arcade modifiers; values are dimensionless, not physical robot specifications. */
public enum VirtualModule {
    STANDARD_MOBILITY("standard", "mobility", "Equilibrio", 0, 0, 0, ""),
    AGILE("agile", "mobility", "Agilidad", 1, 8, -8, ""),
    SPRINT("sprint", "mobility", "Sprint", 2, 14, -14, "navigator"),
    STANDARD_ENDURANCE("standard", "endurance", "Equilibrio", 0, 0, 0, ""),
    RESERVE("reserve", "endurance", "Reserva", 1, -8, 8, ""),
    FORTRESS("fortress", "endurance", "Fortaleza", 2, -14, 14, "graduate");

    public static final int BUDGET = 3;
    public final String id, category, name, mission;
    public final int cost, speedDelta, hpDelta;
    VirtualModule(String id, String category, String name, int cost, int speedDelta, int hpDelta, String mission) {
        this.id=id; this.category=category; this.name=name; this.cost=cost;
        this.speedDelta=speedDelta; this.hpDelta=hpDelta; this.mission=mission;
    }
    public boolean unlocked(List<String> claims) { return mission.isEmpty() || claims.contains(mission); }
    public static VirtualModule of(String category, String id) {
        for (VirtualModule module : values()) if (module.category.equals(category) && module.id.equals(id)) return module;
        throw AuthException.invalid("Módulo virtual inválido para esta categoría.");
    }
}
