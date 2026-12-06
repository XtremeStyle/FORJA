CREATE TABLE pilot_equipment (
    pilot_id VARCHAR(36) NOT NULL PRIMARY KEY,
    plate VARCHAR(24) NOT NULL,
    signature VARCHAR(24) NOT NULL,
    CONSTRAINT fk_equipment_pilot FOREIGN KEY(pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    CONSTRAINT chk_equipment_plate CHECK(plate IN ('standard','cadet','navigator','elite')),
    CONSTRAINT chk_equipment_signature CHECK(signature IN ('none','precision','forged'))
);
