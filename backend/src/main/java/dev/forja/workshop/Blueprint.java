package dev.forja.workshop;

import dev.forja.auth.AuthException;
import java.text.Normalizer;
import java.util.Set;

/** Saved cosmetic configuration for a fictional robot. No combat stats are client-controlled. */
public record Blueprint(String slot, String name, String chassis, String paint) {
    private static final Set<String> SLOTS=Set.of("1","2","3","4","5");
    private static final Set<String> CHASSIS=Set.of("atlas","lynx","volt","specter");
    private static final Set<String> PAINTS=Set.of("factory","ember","aurora","ocean","violet","titanium");
    public static String validateSlot(String slot) {
        if(slot==null || !SLOTS.contains(slot)) throw AuthException.invalid("Espacio de garaje inválido.");
        return slot;
    }
    public static Blueprint validate(Blueprint value) {
        if(value==null) throw AuthException.invalid("Diseño requerido.");
        validateSlot(value.slot());
        String name=value.name()==null ? "" : Normalizer.normalize(value.name().strip(), Normalizer.Form.NFC);
        if(name.length()>24 || !name.matches("[\\p{L}\\p{N}][\\p{L}\\p{N} _-]{2,23}")) throw AuthException.invalid("El nombre debe tener entre 3 y 24 letras, números, espacios, guiones o guiones bajos.");
        if(value.chassis()==null || !CHASSIS.contains(value.chassis()) || value.paint()==null || !PAINTS.contains(value.paint())) throw AuthException.invalid("Chasis o acabado inválido.");
        return new Blueprint(value.slot(),name,value.chassis(),value.paint());
    }
}
