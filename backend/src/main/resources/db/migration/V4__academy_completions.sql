CREATE TABLE academy_completions (
    pilot_id VARCHAR(36) NOT NULL,
    challenge_id VARCHAR(12) NOT NULL,
    PRIMARY KEY (pilot_id,challenge_id),
    CONSTRAINT fk_academy_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT chk_academy_challenge CHECK(challenge_id IN ('first','route','precision'))
);
