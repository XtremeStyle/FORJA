package dev.forja.pilot;
import java.util.Optional;
public interface LoadoutStore {
    Optional<Loadout> find(String pilotId);
    void save(String pilotId,Loadout value);
}
