package dev.forja.preview;
import dev.forja.academy.*;
import dev.forja.auth.*;
import dev.forja.championship.*;
import java.nio.file.*;
import java.time.Clock;
import java.util.*;
import java.util.concurrent.*;

public final class ChampionshipChecks {
    static int passed;
    static void check(boolean result,String label){if(!result)throw new AssertionError(label);System.out.println("PASS "+(++passed)+" | "+label);}
    static void rejects(int status,Runnable task,String label){try{task.run();throw new AssertionError(label);}catch(AuthException e){check(e.status()==status,label);}}
    public static void main(String[] args)throws Exception{
        String first="R,F,F,L,F,F,F",longFirst="R,F,F,L,F,F,F,L,R",route="R,F,F,F,F,F,L,F,F,F,F,F",relay="B2,F,E,R,B3,F,E,L,B3,F,E,F";
        check(Challenge.of("first").verifiedSteps(first).orElseThrow()==7,"computed seven actual steps");
        check(Challenge.of("sensor").verifiedSteps("B3,C,E,B3,C,E").orElseThrow()==6,"expanded steps counted, not block count");
        check(Challenge.of("relay").verifiedSteps(relay).orElseThrow()==11,"relay score counts expanded moves");
        check(Challenge.of("first").verifiedSteps("F,F,F").isEmpty(),"collision has no score");
        rejects(400,()->Challenge.of("first").verifiedSteps("eval"),"arbitrary tokens rejected");
        Path dir=Files.createTempDirectory("forja-championship-");Path schema=Path.of(args[0]).resolve("backend/src/main/resources/db/migration/V1__identity.sql");String a,b,c;
        try{
            try(LocalDatabase db=new LocalDatabase(dir.resolve("db"),schema)){
                var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var league=new ChampionshipService(auth,db.championship,Clock.systemUTC());var academy=new AcademyService(auth,db.completions);
                for(String name:List.of("Alpha","Bravo","Charlie"))auth.register(name,name+"@example.invalid","Forja-test-123!");
                a=auth.login("Alpha","Forja-test-123!",null).token();b=auth.login("Bravo","Forja-test-123!",null).token();c=auth.login("Charlie","Forja-test-123!",null).token();
                rejects(401,()->league.get(null),"no private profile for guest");rejects(401,()->league.submit(null,"first",first),"guest cannot write");rejects(401,()->league.visibility(null,"yes"),"guest cannot opt in");
                check(!league.get(a).visible()&&league.get(a).solved()==0&&league.leaderboard().rows().isEmpty(),"private and empty by default");
                rejects(422,()->league.submit(a,"first","F,F,F"),"collision cannot create record");rejects(400,()->league.submit(a,"fake",first),"unknown challenge rejected");
                check(league.get(a).solved()==0,"no state from invalid attempts");
                check(league.submit(a,"first",longFirst).steps()==9,"server computes long valid solution");
                check(league.leaderboard().rows().isEmpty(),"private records not public");
                check(league.submit(a,"first",first).improved()&&league.get(a).totalSteps()==7,"best improves");
                check(!league.submit(a,"first",longFirst).improved()&&league.get(a).totalSteps()==7,"slower attempt cannot overwrite best");
                check(!league.submit(a,"first",first).improved()&&league.get(a).solved()==1,"repeat idempotent");
                check(academy.get(a).xp()==0,"championship grants no duplicate XP");
                rejects(400,()->league.visibility(a,"maybe"),"invalid visibility rejected");
                check(league.visibility(a,"yes").visible()&&league.visibility(a,"yes").visible(),"explicit opt in is idempotent");
                check(league.leaderboard().rows().getFirst().handle().equals("Alpha"),"only opted-in alias displayed");
                check(league.get(b).solved()==0,"owner isolation");
                league.submit(b,"first",first);league.visibility(b,"yes");league.submit(c,"first",longFirst);league.visibility(c,"yes");
                var rows=league.leaderboard().rows();check(rows.size()==3&&rows.get(0).rank()==1&&rows.get(1).rank()==1&&rows.get(2).rank()==3,"equal scores share rank");
                league.submit(c,"route",route);rows=league.leaderboard().rows();check(rows.getFirst().handle().equals("Charlie")&&rows.getFirst().solved()==2,"solved count outranks step sum");
                check(!league.visibility(c,"no").visible()&&league.leaderboard().rows().stream().noneMatch(r->r.handle().equals("Charlie"))&&league.get(c).solved()==2,"opt out hides alias but preserves bests");
                check(league.submit(b,"relay",relay).steps()==11&&league.get(b).solved()==2,"new beacon record accepted by championship schema");
                check(academy.get(b).xp()==0,"verified league record never awards Academy XP");
                String owner=auth.me(b).id();var pool=Executors.newFixedThreadPool(4);
                try{List<Future<Boolean>> work=new ArrayList<>();for(int i=0;i<8;i++){int v=i%2==0?14:12;work.add(pool.submit(()->db.championship.recordBest(owner,"route",v)));}for(var f:work)f.get();}finally{pool.shutdownNow();}
                check(league.get(b).bests().stream().filter(r->r.challenge().equals("route")).count()==1&&league.get(b).totalSteps()==30,"concurrent first inserts retain single best");
                // Fill via repository fixtures only; no artificial public pilot results leave this temporary database.
                for(int i=0;i<21;i++){String name="Fixture_"+i;var pilot=auth.register(name,name+"@example.invalid","Forja-test-123!");db.championship.recordBest(pilot.id(),"first",7);db.championship.setVisible(pilot.id(),true);}
                check(league.leaderboard().rows().size()==20,"public query returns at most 20 rows");
                var limiterLeague=new ChampionshipService(auth,db.championship,Clock.systemUTC());for(int i=0;i<30;i++)limiterLeague.submit(a,"first",first);
                rejects(429,()->limiterLeague.submit(a,"first",first),"write rate limited per pilot");
                check(limiterLeague.submit(b,"first",first).steps()==7,"limiter isolates accounts");
            }
            try(LocalDatabase db=new LocalDatabase(dir.resolve("db"),schema)){
                var auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());var league=new ChampionshipService(auth,db.championship,Clock.systemUTC());
                check(league.get(a).visible()&&league.get(a).totalSteps()==7,"visibility and personal best survive restart");check(!league.get(c).visible()&&league.get(c).solved()==2,"private marks survive restart");auth.logout(a);rejects(401,()->league.get(a),"revoked session rejected");
            }
        }finally{try(var files=Files.walk(dir)){files.sorted(Comparator.reverseOrder()).forEach(p->{try{Files.deleteIfExists(p);}catch(Exception ignored){}});}}
        System.out.println("TOTAL: "+passed+" championship checks passed");
    }
}
