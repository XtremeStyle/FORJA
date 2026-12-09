package dev.forja.online;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import dev.forja.auth.AuthException;
import dev.forja.auth.AuthService;
import java.io.IOException;
import java.net.URI;
import java.time.Clock;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Component
public final class DuelSocket extends TextWebSocketHandler {
    private record Slot(String code, String pilot) {}

    private static final class Peer {
        final Slot slot;
        final String token;
        final WebSocketSession session;
        long lastMessage;
        int lastSequence = -1;

        Peer(Slot slot, String token, WebSocketSession session) {
            this.slot = slot;
            this.token = token;
            this.session = new ConcurrentWebSocketSessionDecorator(session, 1000, 8192);
        }
    }

    private final Map<Slot, Peer> peers = new ConcurrentHashMap<>();
    private final DuelService duels;
    private final AuthService auth;
    private final ObjectMapper json;
    private final Clock clock;

    public DuelSocket(DuelService duels, AuthService auth, ObjectMapper json, Clock clock) {
        this.duels = duels;
        this.auth = auth;
        this.json = json;
        this.clock = clock;
    }

    @Override
    public synchronized void afterConnectionEstablished(WebSocketSession session) throws IOException {
        URI uri = session.getUri();
        String query = uri == null ? null : uri.getRawQuery();
        String token = (String) session.getAttributes().get("forjaSession");
        if (query == null || !query.matches("room=[0-9A-F]{8}")) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        try {
            String code = query.substring(5);
            String pilot = auth.me(token).id();
            duels.connection(pilot, code, true);
            session.setTextMessageSizeLimit(512);
            Slot slot = new Slot(code, pilot);
            session.getAttributes().put("duelSlot", slot);
            Peer old = peers.put(slot, new Peer(slot, token, session));
            if (old != null) close(old, CloseStatus.NORMAL);
        } catch (AuthException e) {
            session.close(CloseStatus.POLICY_VIOLATION);
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        Slot slot = (Slot) session.getAttributes().get("duelSlot");
        if (slot == null) return;
        Peer peer = peers.get(slot);
        if (peer == null || !peer.session.getId().equals(session.getId())) return;
        long now = clock.millis();
        if (now - peer.lastMessage < 30) return;
        peer.lastMessage = now;
        try {
            JsonNode input = json.readTree(message.getPayload());
            if (input == null || !input.isObject() || input.size() != 5 || !validInteger(input, "seq")
                || !validInteger(input, "x") || !validInteger(input, "z")
                || !input.path("attack").isBoolean() || !input.path("boost").isBoolean()) {
                close(peer, CloseStatus.BAD_DATA);
                return;
            }
            int sequence = input.get("seq").intValue();
            if (sequence <= peer.lastSequence) return;
            duels.input(peer.slot.pilot, peer.slot.code,
                new DuelService.Input(input.get("x").intValue(), input.get("z").intValue(),
                    input.get("attack").booleanValue(), input.get("boost").booleanValue()));
            peer.lastSequence = sequence;
        } catch (AuthException | JacksonException e) {
            close(peer, CloseStatus.BAD_DATA);
        }
    }

    private static boolean validInteger(JsonNode input, String name) {
        return input.path(name).isIntegralNumber() && input.path(name).canConvertToInt();
    }

    @Override
    public synchronized void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Slot slot = (Slot) session.getAttributes().get("duelSlot");
        if (slot == null) return;
        Peer peer = peers.get(slot);
        if (peer == null || !peer.session.getId().equals(session.getId())) return;
        peers.remove(slot);
        try {
            duels.connection(slot.pilot, slot.code, false);
        } catch (AuthException ignored) {
            // A timed-out room may already have been removed.
        }
    }

    @Scheduled(fixedRate = 50)
    public void broadcast() {
        duels.tick();
        if (peers.isEmpty()) return;
        Map<String, TextMessage> frames = new HashMap<>();
        for (Peer peer : peers.values()) {
            try {
                String room = peer.slot.code;
                TextMessage message = frames.get(room);
                if (message == null) {
                    message = new TextMessage(json.writeValueAsString(duels.snapshot(room)));
                    frames.put(room, message);
                }
                peer.session.sendMessage(message);
            } catch (AuthException | IOException | JacksonException | IllegalStateException e) {
                close(peer, CloseStatus.GOING_AWAY);
            }
        }
    }

    @Scheduled(fixedDelay = 3000, scheduler = "duelSessionScheduler")
    public void checkSessions() {
        for (Peer peer : peers.values()) {
            try {
                auth.me(peer.token);
            } catch (AuthException e) {
                close(peer, CloseStatus.POLICY_VIOLATION);
            } catch (IllegalStateException unavailable) {
                close(peer, CloseStatus.SERVER_ERROR);
            }
        }
    }

    private static void close(Peer peer, CloseStatus status) {
        try {
            peer.session.close(status);
        } catch (IOException ignored) {
            // Closing a failed transport can itself fail.
        }
    }
}
