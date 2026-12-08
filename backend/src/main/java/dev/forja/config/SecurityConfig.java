package dev.forja.config;

import dev.forja.auth.*;
import dev.forja.http.SessionCookies;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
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
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
public class SecurityConfig {
    private static final String[] PORTAL = {
        "/", "/index.html", "/hub", "/login", "/register", "/about", "/favicon.ico",
        "/main-*.js", "/chunk-*.js", "/polyfills-*.js", "/styles-*.css", "/media/**",
        "/assets/**", "/arena/**", "/legacy/**", "/workshop/**", "/academy/**",
        "/career/**", "/equipment/**", "/championship/**", "/online/**", "/account/**"
    };

    @Bean SecurityFilterChain security(HttpSecurity http,AuthService auth,SessionCookies cookies,@Value("${forja.public-origin}") String origin)throws Exception {
        // Custom CSRF defense: exact allowlisted Origins + non-simple header, no cross-origin CORS.
        Set<String> trustedOrigins=Arrays.stream(origin.split(",")).map(String::trim).filter(s->!s.isEmpty()).collect(Collectors.toUnmodifiableSet());
        if(trustedOrigins.isEmpty())throw new IllegalStateException("At least one trusted frontend origin is required.");
        var guard=new OncePerRequestFilter(){
            @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)throws ServletException,IOException {
                if(req.getRequestURI().startsWith("/api/")) {
                    res.setHeader("Cache-Control","no-store");
                    if(!List.of("GET","HEAD","OPTIONS").contains(req.getMethod())&&(!trustedOrigins.contains(req.getHeader("Origin"))||!"1".equals(req.getHeader("X-Forja-Client")))){write(res,403,"CSRF_REJECTED","Origen de solicitud no permitido.");return;}
                    if(List.of("/api/auth/me","/api/pilot/loadout","/api/story","/api/duel/create","/api/duel/join","/api/duel/live","/api/account/request-verification","/api/workshop","/api/workshop/save","/api/workshop/delete","/api/workshop/modules","/api/academy","/api/academy/complete","/api/career","/api/career/claim","/api/equipment","/api/championship/me","/api/championship/submit","/api/championship/visibility").contains(req.getRequestURI())){
                        try{Pilot pilot=auth.me(cookies.read(req));var context=SecurityContextHolder.createEmptyContext();context.setAuthentication(new UsernamePasswordAuthenticationToken(pilot.id(),null,List.of(new SimpleGrantedAuthority("ROLE_PILOT"))));SecurityContextHolder.setContext(context);}catch(AuthException e){write(res,401,e.code(),e.getMessage());return;}
                    }
                }
                chain.doFilter(req,res);
            }
        };
        return http.csrf(c->c.disable()).cors(c->c.disable()).httpBasic(c->c.disable()).formLogin(c->c.disable()).logout(c->c.disable())
            .sessionManagement(c->c.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(c->c.requestMatchers(HttpMethod.GET,PORTAL).permitAll().requestMatchers(HttpMethod.HEAD,PORTAL).permitAll().requestMatchers("/api/health","/api/championship/leaderboard","/api/account/request-reset","/api/account/reset","/api/account/verify","/api/auth/register","/api/auth/login","/api/auth/logout","/v3/api-docs/**","/swagger-ui/**","/swagger-ui.html").permitAll().requestMatchers("/api/auth/me","/api/pilot/loadout","/api/story","/api/duel/create","/api/duel/join","/api/duel/live","/api/account/request-verification","/api/workshop","/api/workshop/**","/api/academy","/api/academy/**","/api/career","/api/career/**","/api/equipment","/api/championship/**").hasRole("PILOT").anyRequest().denyAll())
            .exceptionHandling(c->c.authenticationEntryPoint((req,res,e)->write(res,401,"UNAUTHORIZED","Inicia sesión.")).accessDeniedHandler((req,res,e)->write(res,403,"FORBIDDEN","Acceso no permitido.")))
            .addFilterBefore(new JsonBodyLimitFilter(), UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(guard, JsonBodyLimitFilter.class).build();
    }
    private static void write(HttpServletResponse res,int status,String code,String message)throws IOException{res.setStatus(status);res.setContentType("application/json");res.setCharacterEncoding(StandardCharsets.UTF_8.name());res.setHeader("Cache-Control","no-store");res.getWriter().write("{\"code\":\""+code+"\",\"message\":\""+message+"\"}");}
}
