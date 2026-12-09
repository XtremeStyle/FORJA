package dev.forja.academy;
import dev.forja.auth.*;
import java.util.*;
/** XP is computed from unique server-verified completions; it is never supplied by a client. */
public final class AcademyService {
    public record Progress(List<String> completed,int xp,int level){}
    public record Result(boolean newlyCompleted,Progress progress){}
    private final AuthService auth;private final CompletionStore store;
    public AcademyService(AuthService auth,CompletionStore store){this.auth=auth;this.store=store;}
    public Progress get(String token){return progress(auth.me(token).id());}
    private Progress progress(String owner){List<String> completed=store.list(owner);int xp=completed.stream().mapToInt(id->Challenge.of(id).xp()).sum();return new Progress(completed,xp,1+xp/150);}
    public Result complete(String token,String id,String program){String owner=auth.me(token).id();Challenge c=Challenge.of(id);
        List<String> order = Challenge.ids();
        List<String> completed = store.list(owner);
        if (!completed.contains(id) && !completed.containsAll(order.subList(0, order.indexOf(id)))) {
            throw new AuthException(409, "CHALLENGE_LOCKED", "Completa los circuitos anteriores primero.");
        }
        if(!c.completes(program))throw new AuthException(422,"CHALLENGE_INCOMPLETE","El programa no llega a la meta sin colisiones.");boolean first=store.record(owner,id);return new Result(first,progress(owner));}
}
