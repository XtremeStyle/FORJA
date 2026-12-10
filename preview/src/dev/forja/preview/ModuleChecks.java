package dev.forja.preview;

import dev.forja.auth.*;
import dev.forja.workshop.*;
import dev.forja.academy.*;
import dev.forja.career.*;
import java.nio.file.*;
import java.time.Clock;
import java.util.*;

public final class ModuleChecks {
    private static int passed;
    static void check(boolean ok,String msg){if(!ok)throw new AssertionError(msg);System.out.println("PASS "+(++passed)+" | "+msg);}
    static void rejects(int status,Runnable action,String msg){try{action.run();throw new AssertionError(msg);}catch(AuthException e){check(e.status()==status,msg);}}
    public static void main(String[] args)throws Exception {
        Path dir=Files.createTempDirectory("forja-modules-"),path=dir.resolve("db"),schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String a,b;
        var basic=new ModuleSelection("1","agile","reserve");var advanced=new ModuleSelection("1","sprint","reserve");
        try(LocalDatabase db=new LocalDatabase(path,schema)){
            var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());
            var workshop=new WorkshopService(auth,db.blueprints);var modules=new ModuleService(auth,db.blueprints,db.career,db.modules);
            var academy=new AcademyService(auth,db.completions);var career=new CareerService(auth,db.completions,db.career);
            auth.register("Pilot_A","a@example.invalid","Test-password-01!");auth.register("Pilot_B","b@example.invalid","Test-password-02!");a=auth.login("Pilot_A","Test-password-01!",null).token();b=auth.login("Pilot_B","Test-password-02!",null).token();
            rejects(401,()->modules.get(null),"guest cannot read private module profile");rejects(401,()->modules.equip(null,basic),"guest cannot persist modules");
            check(modules.get(a).catalog().stream().filter(ModuleService.Item::unlocked).count()==4,"four default modules available");
            check(modules.get(a).budget()==3,"budget defined by server");rejects(404,()->modules.equip(a,basic),"blueprint required");
            workshop.save(a,new Blueprint("1","Atlas One","atlas","factory"));
            rejects(404,()->modules.equip(b,basic),"other owner's slot not writable");rejects(400,()->modules.equip(a,new ModuleSelection("6","agile","reserve")),"slot bounds");
            rejects(400,()->modules.equip(a,new ModuleSelection("1","fortress","standard")),"wrong category rejected");
            rejects(400,()->modules.equip(a,new ModuleSelection("1","sprint","fortress")),"four points exceed budget");
            rejects(409,()->modules.equip(a,advanced),"locked module rejected");
            check(modules.equip(a,basic).configurations().equals(List.of(basic)),"basic modules persisted");
            check(modules.get(b).configurations().isEmpty(),"account isolation");
            academy.complete(a,"first","R,F,F,L,F,F,F");academy.complete(a,"route","R,F,F,F,F,F,L,F,F,F,F,F");career.claim(a,"navigator");
            check(modules.get(a).catalog().stream().anyMatch(m->m.id().equals("sprint")&&m.unlocked()),"verified mission unlocks sprint");
            check(modules.equip(a,advanced).configurations().equals(List.of(advanced)),"upsert advanced configuration");
            rejects(409,()->modules.equip(a,new ModuleSelection("1","standard","fortress")),"graduation required for fortress");
            academy.complete(a,"first","R,F,F,L,F,F,F");academy.complete(a,"precision","L,F,F,F,R,F,L,F,F,R,F,F");career.claim(a,"graduate");
            check(modules.equip(a,new ModuleSelection("1","agile","fortress")).configurations().getFirst().endurance().equals("fortress"),"graduate unlocks fortress");
            rejects(400,()->modules.equip(a,new ModuleSelection("1","sprint","fortress")),"budget holds after both unlocks");
            modules.equip(a,advanced);workshop.save(b,new Blueprint("1","Lynx Two","lynx","factory"));modules.equip(b,basic);
            check(modules.get(b).configurations().equals(List.of(basic)),"same slot independently configurable");
            workshop.save(a,new Blueprint("1","Atlas Edited","atlas","aurora"));check(modules.get(a).configurations().equals(List.of(advanced)),"cosmetic update preserves modules");
            try{db.modules.save(auth.me(b).id(),new ModuleSelection("2","standard","standard"));throw new AssertionError("foreign key");}catch(AuthException e){check(e.status()==404,"database enforces blueprint ownership and existence");}
        }
        try(LocalDatabase db=new LocalDatabase(path,schema)){
            var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var workshop=new WorkshopService(auth,db.blueprints);var modules=new ModuleService(auth,db.blueprints,db.career,db.modules);
            check(modules.get(a).configurations().equals(List.of(advanced)),"modules survive restart");
            workshop.delete(a,"1");check(modules.get(a).configurations().isEmpty()&&modules.get(b).configurations().equals(List.of(basic)),"delete cascades only for owner");
            workshop.save(a,new Blueprint("1","Atlas New","atlas","factory"));check(modules.get(a).configurations().isEmpty(),"recreated slot does not restore deleted modules");auth.logout(a);rejects(401,()->modules.get(a),"revoked session rejected");
        }finally{try(var files=Files.walk(dir)){for(Path p:files.sorted(Comparator.reverseOrder()).toList())Files.deleteIfExists(p);}}
        System.out.println("TOTAL: "+passed+" module checks passed");
    }
}
