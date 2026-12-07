import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { advanceBotTimers } = await loadArenaModule('bot-timers');

const bot=(values={})=>({flipTimer:0,recover:0,roll:1,fxClock:1,damageStage:0,cd:1,active:1,hit:1,impactFlash:1,combo:3,comboTime:1,buffs:{shield:2,charge:.1},...values});

test('buffs, hit state, attack cooldowns and roll decay at the simulation step',()=>{
 const b=bot(),events=advanceBotTimers(b,.5);
 assert.deepEqual(b.buffs,{shield:1.5,charge:0});
 assert.equal(b.comboTime,.5);assert.equal(b.combo,3);
 assert.equal(b.hit,.5);assert.equal(b.impactFlash,.5);
 assert.equal(b.cd,.5);assert.equal(b.active,0);
 assert.ok(Math.abs(b.roll-Math.exp(-3))<1e-12);
 assert.deepEqual(events,{damageEffect:false,recovered:false,flipTarget:0});
});

test('combo clears at expiry and damage effects use the stage cadence',()=>{
 const b=bot({comboTime:.05,fxClock:.01,damageStage:3});
 const events=advanceBotTimers(b,.1);
 assert.equal(b.comboTime,0);assert.equal(b.combo,0);
 assert.equal(b.fxClock,.14);assert.equal(events.damageEffect,true);
 advanceBotTimers(b,.15);assert.equal(b.fxClock,.14);
});

test('recovery fires only for an active overturned robot after its recovery lock',()=>{
 const b=bot({flipTimer:1,recover:.1});
 assert.equal(advanceBotTimers(b,.05,true).recovered,false);
 const events=advanceBotTimers(b,.1,true);
 assert.equal(events.recovered,true);assert.equal(b.flipTimer,.55);assert.equal(b.recover,1.5);assert.equal(events.flipTarget,Math.PI);
 assert.equal(advanceBotTimers(bot(),.1,true).recovered,false);
});
