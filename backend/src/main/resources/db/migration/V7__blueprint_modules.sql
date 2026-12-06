CREATE TABLE blueprint_modules (
    pilot_id VARCHAR(36) NOT NULL,
    slot_id VARCHAR(1) NOT NULL,
    mobility VARCHAR(16) NOT NULL,
    endurance VARCHAR(16) NOT NULL,
    PRIMARY KEY (pilot_id, slot_id),
    CONSTRAINT fk_modules_blueprint FOREIGN KEY (pilot_id,slot_id)
        REFERENCES robot_blueprints(pilot_id,slot_id) ON DELETE CASCADE,
    CONSTRAINT chk_modules_mobility CHECK (mobility IN ('standard','agile','sprint')),
    CONSTRAINT chk_modules_endurance CHECK (endurance IN ('standard','reserve','fortress')),
    CONSTRAINT chk_modules_budget CHECK (NOT (mobility='sprint' AND endurance='fortress'))
);
