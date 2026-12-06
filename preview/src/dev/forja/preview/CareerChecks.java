package dev.forja.preview;
import dev.forja.auth.*;import dev.forja.academy.*;import dev.forja.career.*;
import java.nio.file.*;import java.time.Clock;import java.util.*;import java.util.concurrent.*;
public final class CareerChecks {
    private static int count;
    static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);System.out.println("PASS "+(++count)+" | "+message);}
    static void rejects(int status,Runnable action,String message){try{action.run();throw new AssertionError(message);}catch(AuthException e){check(e.status()==status,message);}}
    public static void main(String[] args)throws Exception{
        Path dir=Files.createTempDirectory("forja-career-"),path=dir.resolve("db"),schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String a,b;
        try(LocalDatabase db=new LocalDatabase(path,schema)){
            var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var career=new CareerService(auth,db.completions,db.career);var academy=new AcademyService(auth,db.completions);
            auth.register("Pilot_A","a@example.invalid","Test-password-01!");auth.register("Pilot_B","b@example.invalid","Test-password-02!");a=auth.login("Pilot_A","Test-password-01!",null).token();b=auth.login("Pilot_B","Test-password-02!",null).token();
            rejects(401,()->career.get(null),"guest cannot read account career");rejects(401,()->career.claim(null,"first_signal"),"guest cannot claim");rejects(400,()->career.claim(a,"bogus"),"invalid mission");rejects(409,()->career.claim(a,"first_signal"),"unearned claim rejected");check(career.get(a).missions().stream().noneMatch(CareerService.MissionView::eligible),"new account locked");
            academy.complete(a,"first","R,F,F,L,F,F,F");check(career.get(a).xp()==100,"academy source of truth");check(career.get(a).missions().getFirst().eligible(),"mission unlocked");
            ExecutorService pool=Executors.newFixedThreadPool(2);try{var futures=pool.invokeAll(List.<Callable<Boolean>>of(()->career.claim(a,"first_signal").newlyClaimed(),()->career.claim(a,"first_signal").newlyClaimed()));check(futures.get(0).get()!=futures.get(1).get(),"concurrent claim awards exactly once");}finally{pool.shutdown();}
            check(!career.claim(a,"first_signal").newlyClaimed(),"retry idempotent");check(career.get(a).xp()==100,"claim cannot double XP");check(career.get(b).missions().stream().noneMatch(CareerService.MissionView::claimed),"owner isolation");rejects(409,()->career.claim(a,"graduate"),"all circuits required");
            academy.complete(a,"route","R,F,F,F,F,F,L,F,F,F,F,F");academy.complete(a,"precision","L,F,F,F,R,F,L,F,F,R,F,F");check(career.get(a).level()==4&&career.get(a).completed()==3,"level and completions derived");check(career.claim(a,"graduate").newlyClaimed(),"graduation claim");
        }
        try(LocalDatabase db=new LocalDatabase(path,schema)){var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var career=new CareerService(auth,db.completions,db.career);check(career.get(a).missions().stream().filter(CareerService.MissionView::claimed).count()==2,"claims persist after DB restart");check(career.get(b).xp()==0,"other account still zero");}
        try(var files=Files.walk(dir)){for(Path p:files.sorted(Comparator.reverseOrder()).toList())Files.deleteIfExists(p);}System.out.println("TOTAL: "+count+" career checks passed");
    }
}
