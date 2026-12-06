package dev.forja.workshop;
import java.util.List;
public interface BlueprintStore {
    List<Blueprint> list(String owner);
    void save(String owner, Blueprint blueprint);
    boolean delete(String owner, String slot);
}
