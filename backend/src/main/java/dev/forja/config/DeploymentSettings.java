package dev.forja.config;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public final class DeploymentSettings {
    private final List<String> origins;
    private final boolean production;

    public DeploymentSettings(@Value("${forja.public-origin}") String configuredOrigins,
            @Value("${forja.production:false}") boolean production,
            @Value("${forja.cookie-secure}") boolean secureCookie,
            @Value("${springdoc.api-docs.enabled}") boolean apiDocs,
            @Value("${springdoc.swagger-ui.enabled}") boolean swaggerUi) {
        this.production = production;
        origins = Arrays.stream(configuredOrigins.split(",", -1))
                .map(String::strip)
                .peek(origin -> validateOrigin(origin, production))
                .distinct()
                .toList();
        if (production && (!secureCookie || apiDocs || swaggerUi)) {
            throw new IllegalArgumentException("Production requires secure cookies and disabled public API documentation.");
        }
    }

    private static void validateOrigin(String origin, boolean production) {
        URI uri;
        try {
            uri = URI.create(origin);
        } catch (IllegalArgumentException error) {
            throw invalidOrigin();
        }
        String scheme = uri.getScheme();
        if (uri.getHost() == null || uri.getRawUserInfo() != null || uri.getRawQuery() != null
                || uri.getRawFragment() != null || !uri.getRawPath().isEmpty()
                || uri.getPort() == 0 || uri.getPort() > 65535
                || !("https".equals(scheme) || !production && "http".equals(scheme))) {
            throw invalidOrigin();
        }
    }

    private static IllegalArgumentException invalidOrigin() {
        return new IllegalArgumentException("Use a bare frontend origin without a trailing slash. Production requires HTTPS.");
    }

    public List<String> origins() {
        return origins;
    }

    public String primaryOrigin() {
        return origins.getFirst();
    }

    public boolean production() {
        return production;
    }
}
