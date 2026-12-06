CREATE TABLE robot_blueprints (
    pilot_id VARCHAR(36) NOT NULL,
    slot_id VARCHAR(1) NOT NULL,
    display_name VARCHAR(24) NOT NULL,
    chassis VARCHAR(12) NOT NULL,
    paint VARCHAR(12) NOT NULL,
    PRIMARY KEY (pilot_id,slot_id),
    CONSTRAINT fk_blueprint_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT chk_blueprint_slot CHECK(slot_id IN ('1','2','3','4','5')),
    CONSTRAINT chk_blueprint_chassis CHECK(chassis IN ('atlas','lynx','volt','specter')),
    CONSTRAINT chk_blueprint_paint CHECK(paint IN ('factory','ember','aurora','ocean','violet','titanium'))
);
