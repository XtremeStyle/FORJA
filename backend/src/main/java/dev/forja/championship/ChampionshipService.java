package dev.forja.championship;

import dev.forja.academy.Challenge;
import dev.forja.auth.*;
import java.time.Clock;
import java.util.*;

/** A virtual programming league, not a verified ranking of local robot combat. */
public final class ChampionshipService {
    public record Profile(boolean visible,List<ChampionshipStore.Best> bests,int solved,int totalSteps) {}
    public record Result(boolean improved,int steps,Profile profile) {}
    public record Row(int rank,String handle,int solved,int totalSteps) {}
    public record Leaderboard(List<Row> rows,int limit) {}
    private final AuthService auth;
    private final ChampionshipStore store;
    private final AttemptLimiter writes;
    public ChampionshipService(AuthService auth,ChampionshipStore store,Clock clock){this.auth=auth;this.store=store;this.writes=new AttemptLimiter(clock,30,60_000);}
    private Profile profile(String owner){List<ChampionshipStore.Best> bests=store.bests(owner);return new Profile(store.visible(owner),bests,bests.size(),bests.stream().mapToInt(ChampionshipStore.Best::steps).sum());}
    public Profile get(String token){return profile(auth.me(token).id());}
    public Profile visibility(String token,String value){String owner=auth.me(token).id();writes.check(owner);if(!"yes".equals(value)&&!"no".equals(value))throw AuthException.invalid("Elige participar o mantener tus resultados privados.");store.setVisible(owner,"yes".equals(value));return profile(owner);}
    public Result submit(String token,String id,String program){
        String owner=auth.me(token).id();writes.check(owner);
        int steps=Challenge.of(id).verifiedSteps(program).orElseThrow(()->new AuthException(422,"CHALLENGE_INCOMPLETE","El recorrido no supera el circuito."));
        boolean improved=store.recordBest(owner,id,steps);return new Result(improved,steps,profile(owner));
    }
    public Leaderboard leaderboard(){
        List<Row> rows=new ArrayList<>();int previousSolved=-1,previousSteps=-1,rank=0;
        for(var standing:store.top()){
            if(previousSolved!=standing.solved()||previousSteps!=standing.totalSteps())rank=rows.size()+1;
            rows.add(new Row(rank,standing.handle(),standing.solved(),standing.totalSteps()));previousSolved=standing.solved();previousSteps=standing.totalSteps();
        }
        return new Leaderboard(List.copyOf(rows),20);
    }
}
