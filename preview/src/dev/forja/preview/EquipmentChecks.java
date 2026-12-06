package dev.forja.preview;
import dev.forja.auth.*;import dev.forja.academy.*;import dev.forja.career.*;import dev.forja.equipment.*;
import java.nio.file.*;import java.time.Clock;import java.util.Comparator;
public final class EquipmentChecks {
    private static int count;
    static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);System.out.println("PASS "+(++count)+" | "+message);}
    static void rejects(int status,Runnable action,String message){try{action.run();throw new AssertionError(message);}catch(AuthException e){check(e.status()==status,message);}}
    public static void main(String[] args)throws Exception{
        Path dir=Files.createTempDirectory("forja-equipment-"),path=dir.resolve("db"),schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String a,b;
        var defaults=EquipmentStore.Selection.defaults();var cadet=new EquipmentStore.Selection("cadet","none");var elite=new EquipmentStore.Selection("elite","forged");
        try(LocalDatabase db=new LocalDatabase(path,schema)){
            var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var career=new CareerService(auth,db.completions,db.career);var academy=new AcademyService(auth,db.completions);var equipment=new EquipmentService(auth,db.career,db.equipment);
            auth.register("Pilot_A","a@example.invalid","Test-password-01!");auth.register("Pilot_B","b@example.invalid","Test-password-02!");a=auth.login("Pilot_A","Test-password-01!",null).token();b=auth.login("Pilot_B","Test-password-02!",null).token();
            rejects(401,()->equipment.get(null),"guest read rejected");rejects(401,()->equipment.equip(null,defaults),"guest write rejected");check(equipment.get(a).equipped().equals(defaults),"default identity");check(equipment.get(a).catalog().stream().filter(EquipmentService.Item::unlocked).count()==2,"two starter items");
            rejects(409,()->equipment.equip(a,cadet),"locked plate rejected");rejects(409,()->equipment.equip(a,elite),"locked signature rejected");rejects(400,()->equipment.equip(a,new EquipmentStore.Selection("none","standard")),"slot mismatch rejected");rejects(400,()->equipment.equip(a,null),"null selection rejected");rejects(400,()->equipment.equip(a,new EquipmentStore.Selection("bad","none")),"unknown id rejected");
            academy.complete(a,"first","R,F,F,L,F,F,F");rejects(409,()->equipment.equip(a,cadet),"completion alone does not claim reward");career.claim(a,"first_signal");check(equipment.equip(a,cadet).equipped().equals(cadet),"claimed plate equipped");check(equipment.get(b).equipped().equals(defaults),"account isolation");rejects(409,()->equipment.equip(b,cadet),"other account cannot equip reward");
            academy.complete(a,"route","R,F,F,F,F,F,L,F,F,F,F,F");academy.complete(a,"precision","L,F,F,F,R,F,L,F,F,R,F,F");career.claim(a,"graduate");check(equipment.equip(a,elite).equipped().equals(elite),"graduation rewards equipped");check(equipment.equip(a,elite).equipped().equals(elite),"idempotent equip");
        }
        try(LocalDatabase db=new LocalDatabase(path,schema)){var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var equipment=new EquipmentService(auth,db.career,db.equipment);check(equipment.get(a).equipped().equals(elite),"SQL persistence after restart");check(equipment.get(b).equipped().equals(defaults),"second account unchanged");check(equipment.equip(a,defaults).equipped().equals(defaults),"restore factory identity");}
        try(var files=Files.walk(dir)){for(Path p:files.sorted(Comparator.reverseOrder()).toList())Files.deleteIfExists(p);}System.out.println("TOTAL: "+count+" equipment checks passed");
    }
}
