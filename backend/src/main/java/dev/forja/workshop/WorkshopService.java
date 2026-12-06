package dev.forja.workshop;
import dev.forja.auth.AuthService;
import dev.forja.auth.AuthException;
import java.util.List;
/** The owner comes exclusively from the authenticated session. */
public final class WorkshopService {
    private final AuthService auth;
    private final BlueprintStore store;
    public WorkshopService(AuthService auth, BlueprintStore store){this.auth=auth;this.store=store;}
    public List<Blueprint> list(String token){return store.list(auth.me(token).id());}
    public Blueprint save(String token, Blueprint input){String owner=auth.me(token).id();Blueprint value=Blueprint.validate(input);store.save(owner,value);return value;}
    public void delete(String token,String slot){String owner=auth.me(token).id();if(!store.delete(owner,Blueprint.validateSlot(slot)))throw new AuthException(404,"BLUEPRINT_NOT_FOUND","No hay un diseño guardado en ese espacio.");}
}
