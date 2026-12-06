package dev.forja.equipment;

import dev.forja.auth.*;
import dev.forja.career.CareerStore;
import java.util.*;

public final class EquipmentService {
    public record Item(String id,String slot,String label,String mission,String color,boolean unlocked) {}
    public record Profile(EquipmentStore.Selection equipped,List<Item> catalog) {}
    private final AuthService auth;
    private final CareerStore career;
    private final EquipmentStore store;
    public EquipmentService(AuthService auth,CareerStore career,EquipmentStore store) {
        this.auth=auth;this.career=career;this.store=store;
    }
    public Profile get(String token) {return view(auth.me(token).id());}
    private Profile view(String owner) {
        List<String> claims=career.claims(owner);
        return new Profile(store.get(owner),Arrays.stream(Equipment.values())
                .map(e->new Item(e.id,e.slot,e.label,e.mission,e.color,e.unlocked(claims))).toList());
    }
    public Profile equip(String token,EquipmentStore.Selection value) {
        String owner=auth.me(token).id();
        if(value==null)throw AuthException.invalid("Selección requerida.");
        Equipment plate=Equipment.of(value.plate(),"plate"),signature=Equipment.of(value.signature(),"signature");
        List<String> claims=career.claims(owner);
        if(!plate.unlocked(claims)||!signature.unlocked(claims))
            throw new AuthException(409,"EQUIPMENT_LOCKED","Reclama primero la misión correspondiente.");
        store.save(owner,value);return view(owner);
    }
}
