CREATE TABLE pilots (
    id VARCHAR(36) PRIMARY KEY,
    handle VARCHAR(24) NOT NULL,
    handle_key VARCHAR(24) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at BIGINT NOT NULL,
    CONSTRAINT uq_pilot_handle UNIQUE(handle_key),
    CONSTRAINT uq_pilot_email UNIQUE(email)
);
CREATE TABLE pilot_sessions (
    token_hash VARCHAR(64) PRIMARY KEY,
    pilot_id VARCHAR(36) NOT NULL,
    expires_at BIGINT NOT NULL,
    CONSTRAINT fk_session_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE
);
CREATE INDEX idx_sessions_pilot ON pilot_sessions(pilot_id);
CREATE INDEX idx_sessions_expiry ON pilot_sessions(expires_at);
