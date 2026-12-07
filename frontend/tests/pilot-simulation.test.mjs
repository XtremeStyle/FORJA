import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { stepPilotSimulation } = await loadArenaModule('pilot-simulation');

const pilot=(values={})=>({i:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,face:0,wheel:0,flip:0,roll:0,flipTimer:0,recover:0,fxClock:1,damageStage:0,cd:0,active:0,hit:0,impactFlash:0,combo:0,comboTime:0,charge:0,spinAngle:0,boostHeld:false,actionHeld:false,hp:100,energy:100,buffs:{shield:0,charge:0,nitro:0},m:{hp:100,speed:5,scale:1,charge:1,kind:'rammer'},...values});
const controls=(values={})=>({throttle:0,turn:0,action:false,recover:false,boost:false,...values});

test('fixed pilot step integrates arcade movement, energy, timers and control time',()=>{
 const b=pilot(),other=pilot({i:1,x:2});
 const result=stepPilotSimulation(b,other,controls({throttle:1}),1/60,{arena:{obstacles:[]}});
 assert.equal(result.drive,1);assert.equal(result.controlTime,1/60);
 assert.ok(b.z>0);assert.ok(b.vz>0);assert.equal(b.energy,100);
 assert.equal(b.charge,0);assert.equal(result.boostStarted,false);
});

test('damage pulse captures its pre-motion position and boost/action edges are returned',()=>{
 const b=pilot({x:1,z:2,face:Math.PI/2,damageStage:2,fxClock:.01,energy:40});
 const result=stepPilotSimulation(b,pilot({x:9}),controls({throttle:1,boost:true,action:true}),1/60,{arena:{obstacles:[]}});
 assert.deepEqual(result.damageEffect,{x:.52,y:.65,z:2,stage:2});
 assert.equal(result.boostStarted,true);assert.equal(result.actionStarted,true);
 assert.equal(b.energy,40+1/60*(-23));assert.ok(b.charge>0);assert.ok(b.x>1);
});

test('Rapier recovery port runs before drive and owns vertical integration',()=>{
 const calls=[],physics={recover:()=>calls.push('recover'),drive:()=>calls.push('drive')};
 const b=pilot({flipTimer:1,y:2,vy:3});
 const result=stepPilotSimulation(b,pilot({x:9}),controls({throttle:1,recover:true}),.1,{physics,arena:{obstacles:[]}});
 assert.equal(result.recovered,true);assert.deepEqual(calls,['recover','drive']);
 assert.equal(b.flipTimer,.55);assert.equal(b.y,2);assert.equal(b.vy,3);
});
