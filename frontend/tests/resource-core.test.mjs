import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { advancePilotResources, resolveBoostState } = await loadArenaModule('resource-core');

const bot=(values={})=>({energy:100,charge:0,spinAngle:0,boostHeld:false,actionHeld:false,flipTimer:0,hp:100,damageStage:0,cd:0,active:0,buffs:{charge:0},m:{charge:1,kind:'rammer'},...values});

test('boost starts once and is barred while empty or overturned',()=>{
 const b=bot();
 assert.deepEqual(resolveBoostState(b,{boost:true}),{boost:true,started:true});
 assert.deepEqual(resolveBoostState(b,{boost:true}),{boost:true,started:false});
 assert.deepEqual(resolveBoostState(b,{boost:false}),{boost:false,started:false});
 assert.deepEqual(resolveBoostState(bot({energy:8}),{boost:true}),{boost:false,started:false});
 assert.deepEqual(resolveBoostState(bot({flipTimer:.1}),{boost:true}),{boost:false,started:false});
});

test('pilots created before thermal fields existed safely initialize heat on their next step',()=>{
 const legacy=bot();delete legacy.heat;delete legacy.overheated;delete legacy.boostHeld;
 const boost=resolveBoostState(legacy,{boost:true});assert.deepEqual(boost,{boost:true,started:true});
 advancePilotResources(legacy,{action:false},.1,boost.boost);
 assert.ok(Math.abs(legacy.heat-3.4)<1e-12);assert.equal(!!legacy.overheated,false);assert.equal(legacy.boostHeld,true);
});

test('energy drain/recharge and charge rates preserve their clamps and modifiers',()=>{
 const b=bot({energy:90,charge:.2,buffs:{charge:1}});
 advancePilotResources(b,{action:true},.1,true);
 assert.equal(b.energy,87.7);
 assert.ok(Math.abs(b.charge-.355)<1e-12);
 const full=bot({energy:99.5});advancePilotResources(full,{action:false},.1,false);assert.equal(full.energy,100);
 const empty=bot({energy:.5,charge:.1});advancePilotResources(empty,{action:false},.1,false);assert.ok(Math.abs(empty.energy-1.7)<1e-12);assert.equal(empty.charge,0);
});

test('action edge, spin penalty and flipper activation use post-charge state',()=>{
 const b=bot({charge:.94,damageStage:2,m:{charge:.5,kind:'flipper'}});
 assert.equal(advancePilotResources(b,{action:true},.01,false).actionStarted,true);
 assert.ok(b.charge>.95);assert.equal(b.active,.45);
 const spin=.01*(b.charge*22*(1-2*.11)+1);
 assert.ok(Math.abs(b.spinAngle-spin)<1e-12);
 assert.equal(advancePilotResources(b,{action:true},.01,false).actionStarted,false);
 assert.equal(b.actionHeld,true);
});

test('boost builds heat, locks at the limit and unlocks only after cooling',()=>{
 const b=bot({energy:100,heat:80});
 assert.deepEqual(resolveBoostState(b,{boost:true}),{boost:true,started:true});
 const started=advancePilotResources(b,{action:false},.25,true);
 assert.equal(b.heat,88.5);assert.equal(b.overheated,true);assert.equal(started.overheatedStarted,true);
 assert.deepEqual(resolveBoostState(b,{boost:true}),{boost:false,started:false});
 advancePilotResources(b,{action:false},2.5,false);
 assert.equal(b.heat,43.5);assert.equal(b.overheated,true);
 advancePilotResources(b,{action:false},.1,false);
 assert.equal(b.heat,41.7);assert.equal(b.overheated,false);
 assert.equal(resolveBoostState(b,{boost:true}).boost,true);
});
