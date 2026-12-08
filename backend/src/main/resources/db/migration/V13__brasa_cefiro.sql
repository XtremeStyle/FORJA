ALTER TABLE pilot_loadouts DROP CONSTRAINT chk_loadout_chassis_v2;
ALTER TABLE pilot_loadouts ADD CONSTRAINT chk_loadout_chassis_v3
    CHECK (chassis IN ('atlas','lynx','volt','specter','kestrel','gavilan','harrier','bulldozer','brasa','cefiro'));

ALTER TABLE robot_blueprints DROP CONSTRAINT chk_blueprint_chassis_v2;
ALTER TABLE robot_blueprints ADD CONSTRAINT chk_blueprint_chassis_v3
    CHECK (chassis IN ('atlas','lynx','volt','specter','kestrel','gavilan','harrier','bulldozer','brasa','cefiro'));
