package dev.forja.preview;
import dev.forja.auth.*;
import dev.forja.workshop.*;
import java.nio.file.*;
import java.time.Clock;
import java.util.Comparator;
public final class WorkshopChecks {
    private static int passed;
    static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);System.out.println("PASS "+(++passed)+" | "+message);}
    static void rejects(int status,Runnable action,String message){try{action.run();throw new AssertionError(message);}catch(AuthException e){check(e.status()==status,message);}}
    public static void main(String[] args)throws Exception{
        Path dir=Files.createTempDirectory("forja-workshop-"),path=dir.resolve("db"),schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String a,b;
        var original=new Blueprint("1","Aurora One","volt","aurora");var changed=new Blueprint("1","Titanio 2","lynx","titanium");
        try(LocalDatabase db=new LocalDatabase(path,schema)){
            var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var service=new WorkshopService(auth,db.blueprints);
            auth.register("Pilot_A","a@example.invalid","Test-password-01!");auth.register("Pilot_B","b@example.invalid","Test-password-02!");a=auth.login("Pilot_A","Test-password-01!",null).token();b=auth.login("Pilot_B","Test-password-02!",null).token();
            rejects(401,()->service.list(null),"guest cannot list persistent designs");rejects(401,()->service.save(null,original),"guest cannot save");rejects(401,()->service.delete(null,"1"),"guest cannot delete");check(service.list(a).isEmpty(),"new collection empty");
            rejects(400,()->service.save(a,new Blueprint("6","Atlas One","atlas","factory")),"sixth slot rejected");rejects(400,()->service.save(a,new Blueprint("1","<script>","atlas","factory")),"markup rejected");rejects(400,()->service.save(a,new Blueprint("1","Valid Name","hack","factory")),"invalid chassis rejected");rejects(400,()->service.save(a,new Blueprint("1","Valid Name","atlas","#abcdef")),"arbitrary color rejected");rejects(400,()->service.save(a,new Blueprint("1",null,"atlas","factory")),"missing name rejected");
            check(service.save(a,original).equals(original),"create persisted design");check(service.list(b).isEmpty(),"owner isolation");rejects(404,()->service.delete(b,"1"),"other pilot cannot delete owner's design");check(service.save(a,changed).equals(changed)&&service.list(a).size()==1,"upsert replaces only selected slot");check(service.save(b,original).equals(original),"same slot allowed for other pilot");for(int i=2;i<=5;i++)service.save(a,new Blueprint(String.valueOf(i),"Atlas "+i,"atlas","factory"));check(service.list(a).size()==5,"all five slots available");check(service.list(b).size()==1,"other collection unaffected");
        }
        try(LocalDatabase db=new LocalDatabase(path,schema)){var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var service=new WorkshopService(auth,db.blueprints);check(service.list(a).size()==5&&service.list(a).getFirst().equals(changed),"collection survives database restart");service.delete(a,"1");check(service.list(a).size()==4&&service.list(b).getFirst().equals(original),"delete only owner's slot");auth.logout(a);rejects(401,()->service.save(a,original),"revoked session rejected");}
        try(var files=Files.walk(dir)){files.sorted(Comparator.reverseOrder()).forEach(p->{try{Files.deleteIfExists(p);}catch(Exception ignored){}});}System.out.println("TOTAL: "+passed+" workshop checks passed");
    }
}
