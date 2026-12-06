package dev.forja.auth;

/** Public identity: credentials are deliberately absent. */
public record Pilot(String id, String handle, String email, long createdAt) {}
