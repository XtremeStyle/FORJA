CREATE TABLE pilot_loadouts (
    pilot_id VARCHAR(36) PRIMARY KEY,
    chassis VARCHAR(12) NOT NULL,
    arena VARCHAR(12) NOT NULL,
    difficulty VARCHAR(10) NOT NULL,
    CONSTRAINT fk_loadout_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT chk_loadout_chassis CHECK(chassis IN ('atlas','lynx','volt','specter')),
    CONSTRAINT chk_loadout_arena CHECK(arena IN ('foundry','neon','hangar')),
    CONSTRAINT chk_loadout_difficulty CHECK(difficulty IN ('easy','normal','hard'))
);
