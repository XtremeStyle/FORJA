package dev.forja.workshop;

import dev.forja.auth.AuthException;
import java.util.List;

public record ModuleSelection(String slot, String mobility, String endurance) {
    public static ModuleSelection validate(ModuleSelection value, List<String> claims) {
        if (value == null) throw AuthException.invalid("Configuración requerida.");
        Blueprint.validateSlot(value.slot());
        var a=VirtualModule.of("mobility",value.mobility());
        var b=VirtualModule.of("endurance",value.endurance());
        if (a.cost+b.cost>VirtualModule.BUDGET) throw AuthException.invalid("La configuración supera los 3 puntos disponibles.");
        if (!a.unlocked(claims)||!b.unlocked(claims)) throw new AuthException(409,"MODULE_LOCKED","Reclama la misión correspondiente para guardar este módulo.");
        return value;
    }
}
