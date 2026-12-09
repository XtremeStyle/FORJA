package dev.forja.config;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import dev.forja.auth.AccountLinkService;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Sends account links over HTTPS without writing credentials or message contents to application logs. */
@Component
public final class AccountMailDelivery implements AccountLinkService.Delivery {
    private static final URI RESEND = URI.create("https://api.resend.com/emails");
    private final ObjectMapper json;
    private final URI endpoint;
    private final String sender;
    private final String apiKey;
    private final String origin;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    public AccountMailDelivery(ObjectMapper json,
            @Value("${FORJA_MAIL_WEBHOOK:}") String webhook,
            @Value("${FORJA_MAIL_API_KEY:}") String webhookKey,
            @Value("${FORJA_RESEND_API_KEY:}") String resendKey,
            @Value("${FORJA_MAIL_FROM:}") String sender,
            DeploymentSettings settings) {
        this.json = json;
        this.origin = settings.primaryOrigin();
        if (webhook.isBlank() != webhookKey.isBlank() || resendKey.isBlank() != sender.isBlank()) {
            throw new IllegalArgumentException("Configure a complete webhook or Resend mail integration.");
        }
        if (!webhook.isBlank() && !resendKey.isBlank()) {
            throw new IllegalArgumentException("Select one mail integration.");
        }
        this.sender = sender.strip();
        this.apiKey = resendKey.isBlank() ? webhookKey : resendKey;
        this.endpoint = resendKey.isBlank() ? webhook.isBlank() ? null : URI.create(webhook) : RESEND;
        if (endpoint != null && !trustedTransport(endpoint, settings.production())) {
            throw new IllegalArgumentException("The account mail integration requires HTTPS or local test HTTP.");
        }
    }

    private static boolean trustedTransport(URI uri, boolean production) {
        if (uri.getHost() == null || uri.getUserInfo() != null || uri.getFragment() != null) return false;
        return "https".equals(uri.getScheme()) || !production && "http".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getHost());
    }

    @Override
    public boolean available() {
        return endpoint != null;
    }

    static Map<String, ?> resendMessage(String sender, String recipient, String purpose, String link) {
        boolean reset = "reset".equals(purpose);
        String action = reset ? "Restablecer contraseña" : "Confirmar correo";
        String expiry = reset ? "15 minutos" : "una hora";
        return Map.of("from", sender, "to", List.of(recipient), "subject", action + " · FORJA",
                "text", action + " de tu cuenta de FORJA. El enlace vence en " + expiry + ".\n\n"
                        + link + "\n\nSi no solicitaste este enlace, puedes ignorar este mensaje.");
    }

    @Override
    public void send(String recipient, String purpose, String token) {
        try {
            String link = origin + "/account/index.html?mode=" + purpose + "#token=" + token;
            Map<String, ?> message = sender.isEmpty()
                    ? Map.of("to", recipient, "template", purpose, "url", link)
                    : resendMessage(sender, recipient, purpose, link);
            String payload = json.writeValueAsString(message);
            HttpRequest request = HttpRequest.newBuilder(endpoint)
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
        } catch (JacksonException e) {
            throw new IllegalStateException("Could not encode account mail request", e);
        }
    }
}
