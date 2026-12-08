package dev.forja.http;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** Reloadable Angular routes when the frontend and API are packaged together. */
@Controller
public class PortalController {
    @GetMapping({"/hub", "/login", "/register", "/about"})
    public String portal() {
        return "forward:/index.html";
    }
}
