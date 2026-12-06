package dev.forja.workshop;
import java.util.List;

public interface ModuleStore {
    List<ModuleSelection> list(String owner);
    void save(String owner, ModuleSelection selection);
}
