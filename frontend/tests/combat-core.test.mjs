import assert from 'node:assert/strict';
import { test } from 'node:test';
import { damageLevel, resolveMeleeImpact, selectMeleeContacts } from '../public/legacy/combat-core.js';

const bot=(values={})=>({hp:100,damageStage:0,flipTimer:0,buffs:{shield:0},m:{hp:100,damage:20,kind:'rammer'},...values});

test('damage stages preserve strict threshold boundaries and knockout stage',()=>{
 const target=bot();
 assert.equal(damageLevel({...target,hp:82}),0);
 assert.equal(damageLevel({...target,hp:81.99}),1);
 assert.equal(damageLevel({...target,hp:60}),1);
 assert.equal(damageLevel({...target,hp:59.99}),2);
 assert.equal(damageLevel({...target,hp:30}),2);
 assert.equal(damageLevel({...target,hp:29.99}),3);
 assert.equal(damageLevel({...target,hp:0}),3);
});

test('impact applies the shield multiplier, capped damage and stage transition',()=>{
 const outcome=resolveMeleeImpact(bot(),bot({hp:40,damageStage:1,buffs:{shield:1}}));
 assert.deepEqual(outcome,{damage:12,hp:28,stage:3,stageChanged:true,flipDuration:0,verticalImpulse:0,heavy:true});
});

test('flippers always cause the existing launch and heavy hit response',()=>{
 const outcome=resolveMeleeImpact(bot({m:{damage:12,kind:'flipper'}}),bot());
 assert.equal(outcome.damage,12);
 assert.equal(outcome.flipDuration,2.4);
 assert.equal(outcome.verticalImpulse,4.1);
 assert.equal(outcome.heavy,true);
});

test('rammer knockdown cadence uses hits before the current impact',()=>{
 const attacker=bot({m:{damage:10,kind:'rammer'}}),defender=bot({hp:39});
 assert.equal(resolveMeleeImpact(attacker,defender,1).flipDuration,0);
 assert.equal(resolveMeleeImpact(attacker,defender,2).flipDuration,1.9);
 assert.equal(resolveMeleeImpact(attacker,defender,2).verticalImpulse,2.5);
});

const pilot=(i,values={})=>({i,x:i?0:0,y:0,z:i?1:0,face:i?Math.PI:0,hp:100,flipTimer:0,cd:0,charge:.75,actionHeld:true,...values});

test('contact selects only charged pilots facing within the existing arc',()=>{
 const a=pilot(0),b=pilot(1);
 assert.deepEqual(selectMeleeContacts(a,b),[[a,b,1],[b,a,-1]]);
 assert.deepEqual(selectMeleeContacts(a,pilot(1,{x:Math.sin(1.31),z:Math.cos(1.31)})),[]);
});

test('KO, overturn, cooldown and uncharged action suppress each pilot independently',()=>{
 assert.deepEqual(selectMeleeContacts(pilot(0,{cd:.01}),pilot(1,{cd:.01})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{charge:.749}),pilot(1,{charge:.749})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{flipTimer:.01}),pilot(1,{flipTimer:.01})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{hp:0}),pilot(1,{hp:0})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{actionHeld:false}),pilot(1,{actionHeld:false})),[]);
 const attacker=pilot(1),cooling=pilot(0,{cd:.01});
 assert.deepEqual(selectMeleeContacts(cooling,attacker),[[attacker,cooling,-1]]);
});
