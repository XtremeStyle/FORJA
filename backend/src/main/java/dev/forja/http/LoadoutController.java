package dev.forja.http;
import dev.forja.pilot.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/pilot/loadout")
public class LoadoutController {
    private final LoadoutService service;private final SessionCookies cookies;
    public LoadoutController(LoadoutService service,SessionCookies cookies){this.service=service;this.cookies=cookies;}
    @GetMapping public ResponseEntity<Loadout> get(HttpServletRequest req){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.get(cookies.read(req)));}
    @PostMapping public ResponseEntity<Loadout> save(@RequestBody Loadout input,HttpServletRequest req){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.save(cookies.read(req),input));}
}
