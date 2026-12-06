package dev.forja.http;

import dev.forja.equipment.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/equipment")
public class EquipmentController {
    private final EquipmentService service;
    private final SessionCookies cookies;
    public EquipmentController(EquipmentService service,SessionCookies cookies) {
        this.service=service;this.cookies=cookies;
    }
    @GetMapping public EquipmentService.Profile get(HttpServletRequest request) {
        return service.get(cookies.read(request));
    }
    @PostMapping public EquipmentService.Profile equip(@RequestBody EquipmentStore.Selection selection,HttpServletRequest request) {
        return service.equip(cookies.read(request),selection);
    }
}
