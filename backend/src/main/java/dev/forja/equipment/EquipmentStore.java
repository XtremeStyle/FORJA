package dev.forja.equipment;

public interface EquipmentStore {
    record Selection(String plate, String signature) {
        public static Selection defaults() { return new Selection("standard", "none"); }
    }
    Selection get(String owner);
    void save(String owner, Selection selection);
}
