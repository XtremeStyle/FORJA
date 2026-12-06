package dev.forja.auth;

import java.util.Optional;

public interface AuthStore {
    record Credential(Pilot pilot, String passwordHash) {}
    void insert(Credential credential);
    Optional<Credential> byIdentifier(String identifier);
    /** Revoke the previous token and insert the new session in one transaction. */
    void rotateSession(String previousHash, String tokenHash, String pilotId, long expiresAt, long now);
    Optional<Pilot> bySession(String tokenHash, long now);
    void revokeSession(String tokenHash);
}
