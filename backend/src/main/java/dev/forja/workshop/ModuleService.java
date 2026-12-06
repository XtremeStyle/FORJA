package dev.forja.workshop;

import dev.forja.auth.*;
import dev.forja.career.CareerStore;
import java.util.*;

/** The server owns the catalog, point budget, eligibility and persistence. */
public final class ModuleService {
    public record Item(String id,String category,String name,int cost,int speedDelta,int hpDelta,String mission,boolean unlocked){}
    public record Profile(int budget,List<Blueprint> designs,List<ModuleSelection> configurations,List<Item> catalog){}
    private final AuthService auth;
    private final BlueprintStore blueprints;
    private final CareerStore career;
    private final ModuleStore store;
    public ModuleService(AuthService auth,BlueprintStore blueprints,CareerStore career,ModuleStore store){
        this.auth=auth;this.blueprints=blueprints;this.career=career;this.store=store;
    }
    private Profile view(String owner){
        List<String> claims=career.claims(owner);
        List<Blueprint> designs=blueprints.list(owner);
        Set<String> slots=new HashSet<>();for(Blueprint b:designs)slots.add(b.slot());
        return new Profile(VirtualModule.BUDGET,designs,store.list(owner).stream().filter(s->slots.contains(s.slot())).toList(),
            Arrays.stream(VirtualModule.values()).map(m->new Item(m.id,m.category,m.name,m.cost,m.speedDelta,m.hpDelta,m.mission,m.unlocked(claims))).toList());
    }
    public Profile get(String token){return view(auth.me(token).id());}
    public Profile equip(String token,ModuleSelection input){
        String owner=auth.me(token).id();
        ModuleSelection value=ModuleSelection.validate(input,career.claims(owner));
        if(blueprints.list(owner).stream().noneMatch(b->b.slot().equals(value.slot())))
            throw new AuthException(404,"BLUEPRINT_NOT_FOUND","Guarda primero un diseño en este espacio.");
        store.save(owner,value);
        return view(owner);
    }
}
