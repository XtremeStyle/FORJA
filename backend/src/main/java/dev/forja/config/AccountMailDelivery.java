package dev.forja.config;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.forja.auth.AccountLinkService;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Sends the link to a configured mail adapter. The token is never written to application logs. */
@Component
public final class AccountMailDelivery implements AccountLinkService.Delivery {
    private final ObjectMapper json;
    private final URI webhook;
    private final String apiKey;
    private final String origin;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    public AccountMailDelivery(ObjectMapper json,
            @Value("${FORJA_MAIL_WEBHOOK:}") String webhook,
            @Value("${FORJA_MAIL_API_KEY:}") String apiKey,
            @Value("${forja.public-origin}") String origin) {
        this.json = json;
        this.webhook = webhook.isBlank() ? null : URI.create(webhook);
        this.apiKey = apiKey;
        this.origin = origin.split(",")[0].strip();
        if (this.webhook != null && !trustedTransport(this.webhook)) {
            throw new IllegalArgumentException("The account mail webhook requires HTTPS or local test HTTP.");
        }
    }

    private static boolean trustedTransport(URI uri) {
        if (uri.getHost() == null || uri.getUserInfo() != null || uri.getFragment() != null) return false;
        return "https".equals(uri.getScheme()) || "http".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getHost());
    }

    @Override
    public boolean available() {
        return webhook != null && !apiKey.isBlank();
    }

    @Override
    public void send(String recipient, String purpose, String token) {
        try {
            String link = origin + "/account/index.html?mode=" + purpose + "#token=" + token;
            String payload = json.writeValueAsString(Map.of("to", recipient, "template", purpose, "url", link));
            HttpRequest request = HttpRequest.newBuilder(webhook)
                .timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();
            client.sendAsync(request, HttpResponse.BodyHandlers.discarding()).whenComplete((response, error) -> {
                if (error != null || response.statusCode() < 200 || response.statusCode() >= 300) {
                    LoggerFactory.getLogger(AccountMailDelivery.class).warn("The account mail adapter could not deliver a link");
                }
            });
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not encode account mail request", e);
        }
    }
}
