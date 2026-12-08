CREATE TABLE campaign_checkpoints (
    pilot_id VARCHAR(36) PRIMARY KEY,
    completed INTEGER NOT NULL,
    CONSTRAINT fk_campaign_pilot FOREIGN KEY (pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT chk_campaign_completed CHECK (completed BETWEEN 1 AND 6)
);
