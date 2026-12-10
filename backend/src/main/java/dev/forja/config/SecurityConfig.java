package dev.forja.config;

import tools.jackson.databind.ObjectMapper;
import dev.forja.auth.AuthException;
import dev.forja.auth.AuthService;
import dev.forja.auth.Pilot;
import dev.forja.http.SessionCookies;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
public class SecurityConfig {
    private static final String[] PORTAL = {
        "/", "/index.html", "/hub", "/login", "/register", "/about", "/favicon.ico",
        "/main-*.js", "/chunk-*.js", "/polyfills-*.js", "/styles-*.css", "/media/**",
        "/assets/**", "/arena/**", "/legacy/**", "/workshop/**", "/academy/**",
        "/career/**", "/equipment/**", "/championship/**", "/online/**", "/account/**"
    };
    private static final String[] PUBLIC_API = {
        "/api/health", "/api/ready", "/api/championship/leaderboard",
        "/api/account/request-reset", "/api/account/reset", "/api/account/verify",
        "/api/auth/register", "/api/auth/login", "/api/auth/logout",
        "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html"
    };
    private static final Set<String> PILOT_API = Set.of(
        "/api/auth/me", "/api/pilot/loadout", "/api/story", "/api/duel/create", "/api/duel/join",
        "/api/duel/live", "/api/account/request-verification", "/api/workshop", "/api/workshop/save",
        "/api/workshop/delete", "/api/workshop/modules", "/api/academy", "/api/academy/complete",
        "/api/career", "/api/career/claim", "/api/equipment", "/api/championship/me",
        "/api/championship/submit", "/api/championship/visibility"
    );
    private static final Map<String, String> PILOT_PAGES = Map.of(
        "/career/index.html", "career", "/career/", "career",
        "/equipment/index.html", "equipment", "/equipment/", "equipment",
        "/championship/index.html", "championship", "/championship/", "championship"
    );
    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS");
    private static final Pattern VERSIONED_ASSET = Pattern.compile(
        "^/(?:(?:main|chunk|polyfills|styles)-[A-Z0-9]{8}\\.(?:js|css)"
        + "|arena/runtime/(?:assets|chunks)/[A-Za-z0-9_]+-[A-Za-z0-9_-]{8}\\.(?:js|wasm)"
        + "|assets/forja-audio/[0-9]+\\.[0-9]+\\.[0-9]+/(?:forja-audio\\.mjs|manifest\\.json))$"
    );
    private static final List<SimpleGrantedAuthority> PILOT_ROLE = List.of(new SimpleGrantedAuthority("ROLE_PILOT"));

    @Bean
    SecurityFilterChain security(HttpSecurity http, AuthService auth, SessionCookies cookies,
            DeploymentSettings settings, ObjectMapper json) throws Exception {
        var guard = new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                    throws ServletException, IOException {
                String path = req.getRequestURI();
                if (PILOT_PAGES.containsKey(path) && SAFE_METHODS.contains(req.getMethod())) {
                    res.setHeader("Cache-Control", "no-store");
                    try {
                        auth.me(cookies.read(req));
                    } catch (AuthException error) {
                        res.sendRedirect("/login?destino=" + PILOT_PAGES.get(path));
                        return;
                    }
                }
                if (path.startsWith("/api/")) {
                    res.setHeader("Cache-Control", "no-store");
                    // The exact origin allowlist and a non-simple header protect cookie mutations.
                    String origin = req.getHeader("Origin");
                    if (!SAFE_METHODS.contains(req.getMethod()) &&
                            (origin == null || !settings.origins().contains(origin)
                            || !"1".equals(req.getHeader("X-Forja-Client")))) {
                        write(json, res, 403, "CSRF_REJECTED", "Origen de solicitud no permitido.");
                        return;
                    }
                    if (PILOT_API.contains(path)) {
                        try {
                            Pilot pilot = auth.me(cookies.read(req));
                            var context = SecurityContextHolder.createEmptyContext();
                            context.setAuthentication(new UsernamePasswordAuthenticationToken(pilot, null, PILOT_ROLE));
                            SecurityContextHolder.setContext(context);
                        } catch (AuthException error) {
                            write(json, res, error.status(), error.code(), error.getMessage());
                            return;
                        }
                    }
                }
                chain.doFilter(req, res);
            }
        };

        String sockets = String.join(" ", settings.origins().stream()
                .map(origin -> origin.replaceFirst("^https", "wss").replaceFirst("^http", "ws")).toList());
        String policy = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; "
                + "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' " + sockets
                + "; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

        return http.csrf(csrf -> csrf.disable()).cors(cors -> cors.disable())
            .httpBasic(basic -> basic.disable()).formLogin(form -> form.disable()).logout(logout -> logout.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(headers -> headers
                .frameOptions(frame -> frame.deny())
                .referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.NO_REFERRER))
                .httpStrictTransportSecurity(hsts -> hsts.requestMatcher(request -> settings.production() || request.isSecure())
                        .includeSubDomains(false))
                .addHeaderWriter((request, response) -> {
                    String path = request.getRequestURI();
                    response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
                    response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
                    response.setHeader("Cross-Origin-Resource-Policy", "same-origin");
                    response.setHeader("X-Content-Type-Options", "nosniff");
                    if (settings.production()) {
                        response.setHeader("Content-Security-Policy", policy);
                    }
                    if ((response.getStatus() == 200 || response.getStatus() == 304)
                            && VERSIONED_ASSET.matcher(path).matches()) {
                        response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
                        response.setDateHeader("Expires", System.currentTimeMillis() + 31_536_000_000L);
                        response.setHeader("Pragma", "");
                    }
                }))
            .authorizeHttpRequests(requests -> requests
                .requestMatchers(HttpMethod.GET, PORTAL).permitAll()
                .requestMatchers(HttpMethod.HEAD, PORTAL).permitAll()
                .requestMatchers(PUBLIC_API).permitAll()
                .requestMatchers(PILOT_API.toArray(String[]::new)).hasRole("PILOT")
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((req,res,error) -> write(json, res, 401, "UNAUTHORIZED", "Inicia sesión."))
                .accessDeniedHandler((req,res,error) -> write(json, res, 403, "FORBIDDEN", "Acceso no permitido.")))
            .addFilterBefore(guard, UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(new JsonBodyLimitFilter(), guard.getClass())
            .build();
    }

    private static void write(ObjectMapper json, HttpServletResponse response, int status,
            String code, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setHeader("Cache-Control", "no-store");
        json.writeValue(response.getWriter(), Map.of("code", code, "message", message));
    }
}
