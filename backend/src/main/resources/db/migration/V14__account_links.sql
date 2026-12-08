ALTER TABLE pilots ADD COLUMN email_verified_at BIGINT;

CREATE TABLE account_links (
    token_hash VARCHAR(64) PRIMARY KEY,
    pilot_id VARCHAR(36) NOT NULL,
    purpose VARCHAR(8) NOT NULL,
    expires_at BIGINT NOT NULL,
    CONSTRAINT fk_account_link_pilot FOREIGN KEY (pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT uq_account_link_purpose UNIQUE (pilot_id, purpose),
    CONSTRAINT chk_account_link_purpose CHECK (purpose IN ('reset','verify'))
);
