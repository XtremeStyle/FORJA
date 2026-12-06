package dev.forja.career;
import dev.forja.auth.*;
import dev.forja.academy.*;
import java.util.*;
/** Immutable Academy completions are the source of truth. No client-supplied rewards or scores. */
public final class CareerService {
    public record MissionView(String id,String title,String description,String reward,boolean eligible,boolean claimed){}
    public record Career(int xp,int level,int completed,int total,List<MissionView> missions){}
    public record Claim(boolean newlyClaimed,Career career){}
    private final AuthService auth;private final CompletionStore completions;private final CareerStore store;
    public CareerService(AuthService auth,CompletionStore completions,CareerStore store){this.auth=auth;this.completions=completions;this.store=store;}
    public Career get(String token){return view(auth.me(token).id());}
    private Career view(String owner){List<String> claimed=store.claims(owner),done=completions.list(owner);int xp=done.stream().mapToInt(id->Challenge.of(id).xp()).sum();return new Career(xp,1+xp/150,done.size(),Challenge.ids().size(),Arrays.stream(Mission.values()).map(m->new MissionView(m.id,m.title,m.description,m.reward,m.eligible(done),claimed.contains(m.id))).toList());}
    public Claim claim(String token,String missionId){String owner=auth.me(token).id();Mission m=Mission.of(missionId);if(!m.eligible(completions.list(owner)))throw new AuthException(409,"MISSION_LOCKED","Completa primero el objetivo verificado.");boolean first=store.claim(owner,m.id);return new Claim(first,view(owner));}
}
