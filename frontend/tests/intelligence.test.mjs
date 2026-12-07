import test from 'node:test';
import assert from 'node:assert/strict';
import {CHALLENGES,compile,simulate,MAX_STEPS} from '../public/academy/challenges.js';
import {synthesizeOpening,INTRO_DURATION_MS} from '../src/app/shared/intro.js';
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
test('finite, deterministic PCM, below peak limit and correct duration',()=>{const samples=synthesizeOpening(),next=synthesizeOpening();assert.equal(samples.length,Math.round(24000*INTRO_DURATION_MS/1000));assert.ok(samples.every(Number.isFinite));assert.deepEqual(samples,next);assert.ok(Math.max(...samples.map(Math.abs))>.15);assert.ok(Math.max(...samples.map(Math.abs))<.95);assert.equal(samples[0],0);assert.ok(Math.abs(samples.at(-1))<.01);});

test('opening foley stays quiet before the slide and ends without a click',()=>{
 const x=synthesizeOpening(),rate=24000;
 const rms=(a,b)=>Math.sqrt(x.slice(a*rate,b*rate).reduce((s,v)=>s+v*v,0)/((b-a)*rate));
 assert.ok(rms(.6,1.3)<rms(1.85,2.4)*.25);
 assert.ok(rms(2.56,2.67)>rms(.6,1.3));
 assert.ok(Math.abs(x.at(-1))<.002);
});
test('opening sample budget and input bounds',()=>{
 assert.equal(synthesizeOpening(16000).length,43200);
 assert.equal(synthesizeOpening(48000).length,129600);
 assert.throws(()=>synthesizeOpening(1000000),RangeError);
});
