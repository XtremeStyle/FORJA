CREATE TABLE championship_best (
    pilot_id VARCHAR(36) NOT NULL,
    challenge_id VARCHAR(12) NOT NULL,
    steps INTEGER NOT NULL,
    PRIMARY KEY (pilot_id,challenge_id),
    CONSTRAINT fk_champ_best_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT chk_champ_challenge CHECK(challenge_id IN ('first','route','precision','cycles','sensor')),
    CONSTRAINT chk_champ_steps CHECK(steps BETWEEN 1 AND 64)
);
CREATE TABLE championship_public (
    pilot_id VARCHAR(36) PRIMARY KEY,
    CONSTRAINT fk_champ_public_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE
);
