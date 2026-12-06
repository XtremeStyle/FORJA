CREATE TABLE career_claims (
    pilot_id VARCHAR(36) NOT NULL,
    mission_id VARCHAR(24) NOT NULL,
    PRIMARY KEY(pilot_id,mission_id),
    CONSTRAINT fk_career_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT chk_career_mission CHECK(mission_id IN ('first_signal','navigator','precision','graduate'))
);
