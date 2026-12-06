ALTER TABLE academy_completions DROP CONSTRAINT chk_academy_challenge;
ALTER TABLE academy_completions ADD CONSTRAINT chk_academy_challenge_v2 CHECK(challenge_id IN ('first','route','precision','cycles','sensor'));
