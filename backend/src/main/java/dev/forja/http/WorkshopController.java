package dev.forja.http;
import dev.forja.workshop.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/workshop")
public class WorkshopController {
    private final WorkshopService service; private final SessionCookies cookies;
    public WorkshopController(WorkshopService service, SessionCookies cookies){this.service=service;this.cookies=cookies;}
    @GetMapping public ResponseEntity<List<Blueprint>> list(HttpServletRequest req){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.list(cookies.read(req)));}
    @PostMapping("/save") public ResponseEntity<Blueprint> save(@RequestBody Blueprint input,HttpServletRequest req){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.save(cookies.read(req),input));}
    public record DeleteRequest(String slot){}
    @PostMapping("/delete") public ResponseEntity<Void> delete(@RequestBody DeleteRequest input,HttpServletRequest req){service.delete(cookies.read(req),input==null?null:input.slot());return ResponseEntity.noContent().build();}
}
