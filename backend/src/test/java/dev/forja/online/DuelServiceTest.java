package dev.forja.online;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import dev.forja.auth.AuthException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class DuelServiceTest {
    private final DuelService duels = new DuelService(Clock.fixed(Instant.ofEpochMilli(1000), ZoneOffset.UTC));

    @Test
    void aRoomHasExactlyTwoAuthenticatedSeats() {
        DuelService.Seat host = duels.create("host");
        assertEquals(host, duels.create("host"));
        assertEquals(1, duels.join("guest", host.code()).side());
        assertEquals(1, duels.join("guest", host.code()).side());
        assertEquals(409, assertThrows(AuthException.class, () -> duels.join("third", host.code())).status());
        assertEquals(401, assertThrows(AuthException.class, () -> duels.side("third", host.code())).status());
    }

    @Test
    void serverMovesBothPilotsAndResumesFromTheSameState() {
        String room = linkedRoom();
        duels.input("host", room, new DuelService.Input(1, 0, false, false));
        duels.input("guest", room, new DuelService.Input(-1, 0, false, true));
        duels.tick();
        DuelService.Snapshot moved = duels.snapshot(room);
        assertTrue(moved.first().x() > -5);
        assertTrue(moved.second().x() < 5);
        assertTrue(moved.second().energy() < 100);
        duels.connection("guest", room, false);
        duels.tick();
        assertEquals("reconnecting", duels.snapshot(room).status());
        assertEquals(moved.tick(), duels.snapshot(room).tick());
        duels.connection("guest", room, true);
        duels.tick();
        assertEquals("playing", duels.snapshot(room).status());
        assertEquals(moved.second().x(), duels.snapshot(room).second().x());
        assertEquals(400, assertThrows(AuthException.class,
            () -> duels.input("host", room, new DuelService.Input(2, 0, false, false))).status());
    }

    @Test
    void onlyServerRangeAndResourcesDetermineDamageAndWinner() {
        String room = linkedRoom();
        duels.input("host", room, new DuelService.Input(1, 0, true, false));
        duels.tick();
        assertEquals(100, duels.snapshot(room).second().health());
        for (int tick = 0; tick < 62; tick++) duels.tick();
        duels.input("host", room, new DuelService.Input(0, 0, true, false));
        for (int tick = 0; tick < 400; tick++) duels.tick();
        DuelService.Snapshot result = duels.snapshot(room);
        assertEquals("finished", result.status());
        assertEquals(0, result.second().health());
        assertEquals(0, result.winner());
    }

    private String linkedRoom() {
        String room = duels.create("host").code();
        duels.join("guest", room);
        duels.connection("host", room, true);
        duels.connection("guest", room, true);
        return room;
    }
}
