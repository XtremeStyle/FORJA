package dev.forja.http;
import dev.forja.workshop.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workshop/modules")
public class ModuleController {
    private final ModuleService service; private final SessionCookies cookies;
    public ModuleController(ModuleService service,SessionCookies cookies){this.service=service;this.cookies=cookies;}
    @GetMapping public ResponseEntity<ModuleService.Profile> get(HttpServletRequest req){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.get(cookies.read(req)));}
    @PostMapping public ResponseEntity<ModuleService.Profile> equip(@RequestBody ModuleSelection input,HttpServletRequest req){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.equip(cookies.read(req),input));}
}
