package dev.forja.preview;
import dev.forja.auth.*;
import dev.forja.pilot.*;
import java.nio.file.*;
import java.time.Clock;
import java.util.Comparator;
public final class LoadoutChecks {
    private static int passed;
    static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);System.out.println("PASS "+(++passed)+" | "+message);}
    static void rejects(int status,Runnable action,String message){try{action.run();throw new AssertionError(message);}catch(AuthException e){check(e.status()==status,message);}}
    public static void main(String[] args)throws Exception{
        Path dir=Files.createTempDirectory("forja-loadout-"),path=dir.resolve("db"),schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");
        var expected=new Loadout("volt","neon","hard");var other=new Loadout("lynx","hangar","easy");String a,b;
        try(LocalDatabase db=new LocalDatabase(path,schema)){
            var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var service=new LoadoutService(auth,db.loadouts);
            auth.register("Pilot_A","a@example.invalid","Test-password-01!");auth.register("Pilot_B","b@example.invalid","Test-password-02!");a=auth.login("Pilot_A","Test-password-01!",null).token();b=auth.login("Pilot_B","Test-password-02!",null).token();
            rejects(401,()->service.get(null),"anonymous read rejected");rejects(401,()->service.save(null,expected),"anonymous write rejected");check(service.get(a).equals(Loadout.DEFAULT),"new pilot has default loadout");rejects(400,()->service.save(a,new Loadout("invalid","neon","hard")),"invalid chassis rejected");rejects(400,()->service.save(a,new Loadout("atlas","invalid","hard")),"invalid arena rejected");rejects(400,()->service.save(a,new Loadout("atlas","neon","invalid")),"invalid difficulty rejected");rejects(400,()->service.save(a,new Loadout(null,"neon","hard")),"missing field rejected");check(service.save(a,expected).equals(expected),"create favorite");check(service.get(b).equals(Loadout.DEFAULT),"other pilot isolated");service.save(b,other);service.save(a,new Loadout("specter","foundry","normal"));check(service.get(a).chassis().equals("specter")&&service.get(b).equals(other),"update only owner's row");service.save(a,expected);
        }
        try(LocalDatabase db=new LocalDatabase(path,schema)){var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var service=new LoadoutService(auth,db.loadouts);check(service.get(a).equals(expected)&&service.get(b).equals(other),"both configurations survive database reopen");auth.logout(a);rejects(401,()->service.save(a,other),"revoked session cannot write");}
        try(var files=Files.walk(dir)){files.sorted(Comparator.reverseOrder()).forEach(p->{try{Files.deleteIfExists(p);}catch(Exception ignored){}});}System.out.println("TOTAL: "+passed+" loadout checks passed");
    }
}
