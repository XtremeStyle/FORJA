package dev.forja.config;

import dev.forja.http.SessionCookies;
import dev.forja.online.DuelSocket;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.HandshakeInterceptor;

@Configuration
@EnableWebSocket
@EnableScheduling
public class DuelSocketConfig implements WebSocketConfigurer {
    private final DuelSocket socket;
    private final SessionCookies cookies;
    private final String[] origins;

    public DuelSocketConfig(DuelSocket socket, SessionCookies cookies, DeploymentSettings settings) {
        this.socket = socket;
        this.cookies = cookies;
        this.origins = settings.origins().toArray(String[]::new);
    }

    // Database validation may block while a remote database wakes up.
    @Bean(defaultCandidate = false)
    ThreadPoolTaskScheduler duelSessionScheduler() {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setThreadNamePrefix("duel-session-");
        return scheduler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(socket, "/api/duel/live").setAllowedOrigins(origins).addInterceptors(new HandshakeInterceptor() {
            @Override
            public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                    WebSocketHandler handler, Map<String, Object> attributes) {
                if (!(request instanceof ServletServerHttpRequest servlet)) return false;
                String token = cookies.read(servlet.getServletRequest());
                if (token == null) return false;
                attributes.put("forjaSession", token);
                return true;
            }

            @Override
            public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                    WebSocketHandler handler, Exception error) {}
        });
    }
}
