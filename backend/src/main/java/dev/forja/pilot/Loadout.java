package dev.forja.pilot;
import java.util.Set;
import dev.forja.auth.AuthException;
/** Favorite arcade configuration. Not an entitlement, score or verified match. */
public record Loadout(String chassis,String arena,String difficulty) {
    public static final Loadout DEFAULT = new Loadout("atlas","foundry","normal");
    private static final Set<String> ARENAS=Set.of("foundry","neon","hangar");
    private static final Set<String> LEVELS=Set.of("easy","normal","hard");
    public static Loadout validate(Loadout value){
        if(value==null||value.arena()==null||value.difficulty()==null||!ChassisCatalog.contains(value.chassis())||!ARENAS.contains(value.arena())||!LEVELS.contains(value.difficulty()))throw AuthException.invalid("Configuración de arena no válida.");
        return value;
    }
}
