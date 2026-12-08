package dev.forja.online;

import dev.forja.auth.AuthException;
import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/** Authoritative exhibition. This state has no path to account rewards or rankings. */
public final class DuelService {
    private static final int MAX_ROOMS = 24;
    private static final long ROOM_LIFETIME = 10 * 60_000;
    private static final int MATCH_TICKS = 20 * 60;
    private static final Input IDLE = new Input(0, 0, false, false);
    private final Clock clock;
    private final Map<String, Room> rooms = new LinkedHashMap<>();

    public record Input(int x, int z, boolean attack, boolean boost) {}
    public record Seat(String code, int side) {}
    public record BotState(double x, double z, double angle, int health, int energy, int heat, boolean attacking) {}
    public record Snapshot(String status, int tick, int seconds, int winner, BotState first, BotState second) {}

    public DuelService(Clock clock) {
        this.clock = clock;
    }

    public synchronized Seat create(String pilot) {
        expire();
        for (var entry : rooms.entrySet()) {
            Room room = entry.getValue();
            if (room.first.pilot.equals(pilot) && room.second == null) return new Seat(entry.getKey(), 0);
        }
        if (rooms.size() >= MAX_ROOMS) throw new AuthException(429, "DUEL_CAPACITY", "No hay salas libres todavía.");
        String code;
        do {
            code = UUID.randomUUID().toString().substring(0, 8).toUpperCase(java.util.Locale.ROOT);
        } while (rooms.containsKey(code));
        rooms.put(code, new Room(pilot, clock.millis()));
        return new Seat(code, 0);
    }

    public synchronized Seat join(String pilot, String code) {
        expire();
        Room room = room(code);
        if (room.first.pilot.equals(pilot)) return new Seat(code, 0);
        if (room.second == null) {
            room.second = new Bot(pilot, 5, -Math.PI / 2);
            return new Seat(code, 1);
        }
        if (room.second.pilot.equals(pilot)) return new Seat(code, 1);
        throw new AuthException(409, "DUEL_FULL", "La sala ya tiene dos pilotos.");
    }

    public synchronized int side(String pilot, String code) {
        Room room = room(code);
        if (room.first.pilot.equals(pilot)) return 0;
        if (room.second != null && room.second.pilot.equals(pilot)) return 1;
        throw AuthException.unauthorized();
    }

    public synchronized void connection(String pilot, String code, boolean connected) {
        Room room = room(code);
        Bot bot = side(pilot, code) == 0 ? room.first : room.second;
        bot.connected = connected;
        bot.input = IDLE;
    }

    public synchronized void input(String pilot, String code, Input input) {
        if (input.x < -1 || input.x > 1 || input.z < -1 || input.z > 1) throw AuthException.invalid("Dirección inválida.");
        Room room = room(code);
        Bot bot = side(pilot, code) == 0 ? room.first : room.second;
        bot.input = input;
        bot.inputAt = clock.millis();
    }

    public synchronized Snapshot snapshot(String code) {
        Room room = room(code);
        int seconds = (MATCH_TICKS - room.tick + 19) / 20;
        String status = room.finished ? "finished" : room.second == null || room.tick == 0 ? "waiting"
            : room.first.connected && room.second.connected ? "playing" : "reconnecting";
        return new Snapshot(status, room.tick, seconds, room.winner, room.first.snapshot(),
            room.second == null ? null : room.second.snapshot());
    }

    public synchronized void tick() {
        expire();
        long now = clock.millis();
        for (Room room : rooms.values()) {
            Bot a = room.first;
            Bot b = room.second;
            if (room.finished || b == null || !a.connected || !b.connected) continue;
            room.tick++;
            a.drive(now);
            b.drive(now);
            double distance = Math.hypot(a.x - b.x, a.z - b.z);
            boolean hitA = a.swing(distance);
            boolean hitB = b.swing(distance);
            if (hitA) b.health = Math.max(0, b.health - 12);
            if (hitB) a.health = Math.max(0, a.health - 12);
            if (a.health == 0 || b.health == 0 || room.tick == MATCH_TICKS) {
                room.finished = true;
                room.winner = a.health == b.health ? -1 : a.health > b.health ? 0 : 1;
            }
        }
    }

    private Room room(String code) {
        Room room = code == null ? null : rooms.get(code);
        if (room == null) throw new AuthException(404, "DUEL_NOT_FOUND", "Sala no encontrada o vencida.");
        return room;
    }

    private void expire() {
        long now = clock.millis();
        rooms.values().removeIf(room -> now - room.created >= ROOM_LIFETIME);
    }

    private static final class Room {
        final Bot first;
        final long created;
        Bot second;
        int tick;
        int winner = -1;
        boolean finished;

        Room(String pilot, long created) {
            this.first = new Bot(pilot, -5, Math.PI / 2);
            this.created = created;
        }
    }

    private static final class Bot {
        final String pilot;
        double x;
        double z;
        double angle;
        int health = 100;
        int energy = 100;
        int heat;
        int cooldown;
        boolean attacking;
        boolean connected;
        Input input = IDLE;
        long inputAt;

        Bot(String pilot, double x, double angle) {
            this.pilot = pilot;
            this.x = x;
            this.angle = angle;
        }

        void drive(long now) {
            if (now - inputAt > 500) input = IDLE;
            if (cooldown > 0) cooldown--;
            attacking = cooldown > 6;
            boolean moving = input.x != 0 || input.z != 0;
            boolean boosting = moving && input.boost && energy > 8 && heat < 80;
            energy = boosting ? energy - 2 : Math.min(100, energy + 1);
            heat = boosting ? Math.min(100, heat + 2) : Math.max(0, heat - 1);
            if (!moving) return;
            angle = Math.atan2(input.x, input.z);
            double speed = boosting ? 0.27 : 0.16;
            x = Math.clamp(x + Math.sin(angle) * speed, -9, 9);
            z = Math.clamp(z + Math.cos(angle) * speed, -6, 6);
        }

        boolean swing(double distance) {
            if (!input.attack || cooldown > 0 || energy < 10 || heat >= 90) return false;
            energy -= 10;
            heat = Math.min(100, heat + 10);
            cooldown = 10;
            attacking = true;
            return distance < 1.9;
        }

        BotState snapshot() {
            return new BotState(x, z, angle, health, energy, heat, attacking);
        }
    }
}
