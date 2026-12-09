import test from 'node:test';
import assert from 'node:assert/strict';
import {CHALLENGES,compile,simulate,MAX_STEPS} from '../public/academy/challenges.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { SCENES, SFX, VERSION } from '../public/assets/forja-audio/1.4.0/forja-audio.mjs';
import { INTRO_DURATION_MS } from '../src/app/shared/intro.js';
const cycles=CHALLENGES.find(c=>c.id==='cycles'), sensor=CHALLENGES.find(c=>c.id==='sensor'),relay=CHALLENGES.find(c=>c.id==='relay');
const loop='B3,F,E,B3,F,E,R,B3,F,E'.split(',');
const smart='B3,C,E,B3,C,E'.split(',');
const beacon='B2,F,E,R,B3,F,E,L,B3,F,E,F'.split(',');
test('orbital puzzle verifies with bounded cycles',()=>{const run=simulate(cycles,loop);assert.equal(run.ok,true);assert.equal(run.frames.length,11);assert.equal(run.frames[1].index,1);assert.equal(run.frames[3].index,1);});
test('sensor puzzle exercises both outcomes',()=>{const run=simulate(sensor,smart);assert.equal(run.ok,true);assert.ok(run.frames.some(f=>f.decision==='clear'));assert.ok(run.frames.some(f=>f.decision==='blocked'));});
test('relay puzzle tracks ordered beacons through expanded loop commands',()=>{const run=simulate(relay,beacon);assert.equal(run.ok,true);assert.equal(run.frames.findIndex(f=>f.checkpoint===1),2);assert.equal(run.frames.findIndex(f=>f.checkpoint===2),6);assert.equal(compile(relay,beacon).steps.length,11);});
test('explicit path alone cannot satisfy the sensor lesson',()=>assert.equal(simulate(sensor,['F','F','R','F','F','F']).reason,'objective'));
test('legacy stages reject advanced instructions',()=>assert.equal(simulate(CHALLENGES[0],['C']).reason,'invalid'));
test('nested loops expand deterministically',()=>assert.equal(compile(sensor,['B2','B3','C','E','E']).steps.length,6));
for(const tokens of [['B2','E'],['B3','F'],['E','F'],['B2','B2','B2','F','E','E','E'],['F','eval'],['F',null],['B3','B3',...Array(8).fill('F'),'E','E']])test('rejects invalid bounded program '+JSON.stringify(tokens),()=>assert.equal(compile(sensor,tokens),null));
test('packaged audio is byte-for-byte the pinned module and within the opening download budget', () => {
 const manifest = JSON.parse(readFileSync(new URL('../public/assets/forja-audio/1.4.0/manifest.json', import.meta.url)));
 const library = readFileSync(new URL('../public/assets/forja-audio/1.4.0/forja-audio.mjs', import.meta.url));
 assert.equal(VERSION, '1.4.0');
 assert.equal(manifest.version, VERSION);
 assert.equal(manifest.bytes, library.length);
 assert.equal(createHash('sha256').update(library).digest('hex'), manifest.sha256);
 assert.ok(library.length < 60 * 1024);
});
test('opening uses the industrial door cue and retains its bounded presentation time', () => {
 assert.equal(INTRO_DURATION_MS, 2700);
 assert.ok(SFX.door);
 assert.notEqual(SFX.door, SFX.hydraulics);
});
test('menu, workshop, academy, contract and combat have separate soundtracks', () => {
 const tracks = ['menu', 'workshop', 'academy', 'contract', 'arena', 'boss'].map(id => SCENES[id].track);
 assert.equal(new Set(tracks).size, 6);
 assert.equal(SCENES.victory.loop, false);
 assert.equal(SCENES.defeat.loop, false);
});
