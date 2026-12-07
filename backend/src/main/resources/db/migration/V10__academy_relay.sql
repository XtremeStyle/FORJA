ALTER TABLE academy_completions DROP CONSTRAINT chk_academy_challenge_v2;
ALTER TABLE academy_completions ADD CONSTRAINT chk_academy_challenge_v3 CHECK(challenge_id IN ('first','route','precision','cycles','sensor','relay'));

ALTER TABLE championship_best DROP CONSTRAINT chk_champ_challenge;
ALTER TABLE championship_best ADD CONSTRAINT chk_champ_challenge_v2 CHECK(challenge_id IN ('first','route','precision','cycles','sensor','relay'));
