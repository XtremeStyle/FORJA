import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { applyPowerUp, canCollectPower, selectPickupCollector } = await loadArenaModule('pickup-core');

const bot=(i,values={})=>({i,x:0,y:0,z:0,hp:100,energy:100,flipTimer:0,buffs:{repair:0,shield:0,charge:0,nitro:0},m:{hp:100},...values});
const type=(id,duration=10)=>({id,duration,respawn:8});
const pickup=(type,x=0,z=0)=>({type,x,z});

test('collection eligibility preserves grounded, alive and per-power-up constraints',()=>{
 const repair=type('repair'),shield=type('shield'),nitro=type('nitro');
 assert.equal(canCollectPower(bot(0,{hp:100}),repair),false);
 assert.equal(canCollectPower(bot(0,{hp:70}),repair),true);
 assert.equal(canCollectPower(bot(0,{y:.35,hp:70}),repair),false);
 assert.equal(canCollectPower(bot(0,{flipTimer:.01,hp:70}),repair),false);
 assert.equal(canCollectPower(bot(0,{hp:0}),repair),false);
 assert.equal(canCollectPower(bot(0,{buffs:{shield:2}}),shield),false);
 assert.equal(canCollectPower(bot(0,{buffs:{nitro:3},energy:64}),nitro),true);
});

test('nearest eligible collector wins while nearly equal arrivals tie fairly',()=>{
 const p=pickup(type('shield'));
 const farther=bot(1,{x:1}),nearer=bot(0,{x:.7});
 assert.equal(selectPickupCollector([farther,nearer],p),nearer);
 const tied=bot(1,{x:.72});
 assert.equal(selectPickupCollector([nearer,tied],p),null);
 assert.equal(selectPickupCollector([nearer,tied],p,{training:true}),nearer);
 assert.equal(selectPickupCollector([farther],pickup(type('shield'),-1,0)),null);
});

test('repair, shield and nitro return the existing bounded state changes',()=>{
 const repaired=applyPowerUp(bot(0,{hp:70}),type('repair'));
 assert.deepEqual(repaired,{hp:92,damageStage:0});
 assert.deepEqual(applyPowerUp(bot(0),type('shield',7)),{buffs:{repair:0,shield:7,charge:0,nitro:0},energy:100});
 assert.deepEqual(applyPowerUp(bot(0,{energy:80}),type('nitro',9)),{buffs:{repair:0,shield:0,charge:0,nitro:9},energy:100});
});

test('coolant clears dangerous heat and capacitor caps weapon charge', () => {
  const coolant = type('coolant', 0);
  const capacitor = type('capacitor', 0);
  assert.equal(canCollectPower(bot(0, { heat: 18 }), coolant), false);
  assert.equal(canCollectPower(bot(0, { heat: 74 }), coolant), true);
  assert.deepEqual(applyPowerUp(bot(0, { heat: 74, overheated: true }), coolant), { heat: 42, overheated: false });
  assert.deepEqual(applyPowerUp(bot(0, { heat: 95, overheated: true }), coolant), { heat: 63, overheated: true });
  assert.equal(canCollectPower(bot(0, { charge: .87 }), capacitor), false);
  assert.deepEqual(applyPowerUp(bot(0, { charge: .66 }), capacitor), { charge: 1 });
});
