package dev.forja.auth;

import java.time.Clock;
import java.util.HashMap;
import java.util.Map;

/** Bounded, synchronized fixed-window limiter for a single backend instance. */
public final class AttemptLimiter {
    private record Window(long end,int count) {}
    private final Map<String,Window> windows=new HashMap<>();
    private final Clock clock;private final int limit;private final long durationMs;
    public AttemptLimiter(Clock clock,int limit,long durationMs){this.clock=clock;this.limit=limit;this.durationMs=durationMs;}
    public synchronized void check(String key){
        long now=clock.millis();Window w=windows.get(key);
        if(w==null||w.end<=now){if(windows.size()>=4096)windows.entrySet().removeIf(e->e.getValue().end<=now);if(windows.size()>=4096&&!windows.containsKey(key))throw limited();windows.put(key,new Window(now+durationMs,1));return;}
        if(w.count>=limit)throw limited();windows.put(key,new Window(w.end,w.count+1));
    }
    private AuthException limited(){return new AuthException(429,"RATE_LIMITED","Demasiados intentos. Espera un momento y vuelve a intentarlo.");}
}
