package dev.forja.pilot;
import dev.forja.auth.AuthService;
/** Ownership is resolved from the authenticated session, never from a request-supplied pilot ID. */
public final class LoadoutService {
    private final AuthService auth;
    private final LoadoutStore store;
    public LoadoutService(AuthService auth,LoadoutStore store){this.auth=auth;this.store=store;}
    public Loadout get(String token){return store.find(auth.me(token).id()).orElse(Loadout.DEFAULT);}
    public Loadout save(String token,Loadout requested){String owner=auth.me(token).id();Loadout valid=Loadout.validate(requested);store.save(owner,valid);return valid;}
}
