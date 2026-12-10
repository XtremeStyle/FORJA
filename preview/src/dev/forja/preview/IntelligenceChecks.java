package dev.forja.preview;

import dev.forja.academy.*;
import dev.forja.auth.*;
import dev.forja.career.*;
import java.nio.file.*;
import java.time.Clock;
import java.util.Comparator;

public final class IntelligenceChecks {
    static int passed;
    static void check(boolean result,String label){if(!result)throw new AssertionError(label);System.out.println("PASS "+(++passed)+" | "+label);}
    static void rejects(int status,Runnable task,String label){try{task.run();throw new AssertionError(label);}catch(AuthException e){check(e.status()==status,label);}}
    public static void main(String[] args)throws Exception{
        Challenge cycles=Challenge.of("cycles"),sensor=Challenge.of("sensor");
        String orbital="B3,F,E,B3,F,E,R,B3,F,E",smart="B3,C,E,B3,C,E",relay="B2,F,E,R,B3,F,E,L,B3,F,E,F";
        check(cycles.completes(orbital),"bounded repeat reaches target");
        check(sensor.completes(smart),"sensor checks clear and blocked branches");
        check(!sensor.completes("F,F,R,F,F,F"),"objective requires both sensor decisions");
        check(!Challenge.of("relay").completes("R,B3,F,E,L,B2,F,E,B3,F,E,F"),"relay requires the first beacon before the second");
        check(!sensor.completes("F,F,F"),"collision rejected");
        rejects(400,()->sensor.completes("B2,E"),"empty loop");
        rejects(400,()->sensor.completes("B3,F"),"unclosed loop");
        rejects(400,()->sensor.completes("E,F"),"unexpected terminator");
        rejects(400,()->sensor.completes("B2,B2,B2,F,E,E,E"),"excessive nesting");
        rejects(400,()->sensor.completes("B3,B3,"+"F,".repeat(8)+"E,E"),"expanded instruction budget");
        rejects(400,()->sensor.completes("F,eval"),"arbitrary instruction");
        rejects(400,()->Challenge.of("first").completes("C"),"legacy lessons unchanged");
        Path dir=Files.createTempDirectory("forja-intelligence-");Path schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String token;
        try{
            try(LocalDatabase db=new LocalDatabase(dir.resolve("db"),schema)){
                var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());
                var academy=new AcademyService(auth,db.completions);var career=new CareerService(auth,db.completions,db.career);
                auth.register("Pilot_A","a@example.invalid","Forja-test-01!");auth.register("Pilot_B","b@example.invalid","Forja-test-02!");
                token=auth.login("Pilot_A","Forja-test-01!",null).token();String other=auth.login("Pilot_B","Forja-test-02!",null).token();
                rejects(401,()->academy.complete(null,"cycles",orbital),"guest cannot submit");
                rejects(422,()->academy.complete(token,"first","F"),"server verifies lesson objective");
                check(academy.get(token).xp()==0,"no XP from failed result");
                rejects(409,()->academy.complete(token,"cycles",orbital),"advanced circuit locked until earlier ones are verified");
                check(academy.complete(token,"first","R,F,F,L,F,F,F").progress().xp()==100,"first circuit reward persists");
                check(academy.complete(token,"route","R,F,F,F,F,F,L,F,F,F,F,F").progress().xp()==250,"route reward persists");
                rejects(409,()->career.claim(token,"graduate"),"original graduation criteria not bypassed");
                check(academy.complete(token,"precision","L,F,F,F,R,F,L,F,F,R,F,F").progress().xp()==450,"precision reward persists");
                check(academy.complete(token,"cycles",orbital).progress().xp()==650,"new loop reward persists");
                check(academy.complete(token,"sensor",smart).progress().xp()==900,"new sensor reward persists");
                check(academy.complete(token,"relay",relay).progress().xp()==1200,"ordered beacon relay reward persists");
                check(!academy.complete(token,"sensor",smart).newlyCompleted(),"repeat idempotent");
                check(academy.get(other).xp()==0,"isolation across accounts");
                check(career.get(token).total()==6&&career.get(token).completed()==6,"career counts six circuits and current completions");
            }
            try(LocalDatabase db=new LocalDatabase(dir.resolve("db"),schema)){
                var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var academy=new AcademyService(auth,db.completions);
                check(academy.get(token).completed().containsAll(java.util.List.of("cycles","sensor","relay"))&&academy.get(token).xp()==1200,"V10 and verified progress survive restart");
            }
        }finally{try(var files=Files.walk(dir)){files.sorted(Comparator.reverseOrder()).forEach(p->{try{Files.deleteIfExists(p);}catch(Exception ignored){}});}}
        System.out.println("TOTAL: "+passed+" intelligence checks passed");
    }
}
