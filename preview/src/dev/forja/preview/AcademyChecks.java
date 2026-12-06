package dev.forja.preview;
import dev.forja.auth.*;
import dev.forja.academy.*;
import java.nio.file.*;
import java.time.Clock;
import java.util.Comparator;
public final class AcademyChecks {
    private static int passed;
    static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);System.out.println("PASS "+(++passed)+" | "+message);}
    static void rejects(int status,Runnable action,String message){try{action.run();throw new AssertionError(message);}catch(AuthException e){check(e.status()==status,message);}}
    public static void main(String[] args)throws Exception{
        Path dir=Files.createTempDirectory("forja-academy-"),path=dir.resolve("db"),schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String a,b;
        String first="R,F,F,L,F,F,F",route="R,F,F,F,F,F,L,F,F,F,F,F",precision="L,F,F,F,R,F,L,F,F,R,F,F";
        check(Challenge.of("first").completes(first),"first valid solution");check(Challenge.of("route").completes(route),"route valid solution");check(Challenge.of("precision").completes(precision),"precision valid solution");check(!Challenge.of("first").completes("F,F,F"),"collision rejected");check(!Challenge.of("first").completes("R"),"unfinished route rejected");rejects(400,()->Challenge.of("first").completes(first+",eval"),"arbitrary code rejected");rejects(400,()->Challenge.of("first").completes("F,".repeat(13)+"F"),"bounded instruction count");rejects(400,()->Challenge.of("unknown"),"unknown challenge rejected");
        try(LocalDatabase db=new LocalDatabase(path,schema)){
            var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var service=new AcademyService(auth,db.completions);
            auth.register("Pilot_A","a@example.invalid","Test-password-01!");auth.register("Pilot_B","b@example.invalid","Test-password-02!");a=auth.login("Pilot_A","Test-password-01!",null).token();b=auth.login("Pilot_B","Test-password-02!",null).token();
            rejects(401,()->service.get(null),"guest cannot read persistent XP");rejects(401,()->service.complete(null,"first",first),"guest cannot submit XP");check(service.get(a).xp()==0&&service.get(a).level()==1,"new account starts at zero XP");rejects(422,()->service.complete(a,"first","F,F,F"),"invalid result cannot earn XP");check(service.get(a).xp()==0,"failed submission changes nothing");var one=service.complete(a,"first",first);check(one.newlyCompleted()&&one.progress().xp()==100,"server verifies and rewards valid solution");check(!service.complete(a,"first",first).newlyCompleted()&&service.get(a).xp()==100,"repeat does not award duplicate XP");check(service.get(b).xp()==0,"owner isolation");service.complete(a,"route",route);check(service.get(a).level()==2&&service.get(a).xp()==250,"progress level from server XP");service.complete(a,"precision",precision);check(service.get(a).xp()==450&&service.get(a).level()==4,"all challenges and total XP");
        }
        try(LocalDatabase db=new LocalDatabase(path,schema)){var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var service=new AcademyService(auth,db.completions);check(service.get(a).completed().size()==3&&service.get(a).xp()==450,"progress survives database restart");auth.logout(a);rejects(401,()->service.complete(a,"first",first),"revoked session rejected");}
        try(var files=Files.walk(dir)){files.sorted(Comparator.reverseOrder()).forEach(p->{try{Files.deleteIfExists(p);}catch(Exception ignored){}});}System.out.println("TOTAL: "+passed+" academy checks passed");
    }
}
