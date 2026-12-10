import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { advanceActiveMatch, resetTrainingPilots } = await loadArenaModule('match-step');

const pilot=(i,values={})=>({i,x:i?-2:2,y:0,z:0,vx:0,vy:0,vz:0,face:i?Math.PI:0,wheel:0,flip:0,roll:0,flipTimer:0,recover:0,fxClock:1,damageStage:0,cd:0,active:0,hit:0,impactFlash:0,combo:0,comboTime:0,charge:0,spinAngle:0,boostHeld:false,actionHeld:false,hp:100,energy:100,buffs:{shield:0,charge:0,nitro:0},collected:0,m:{hp:100,speed:5,scale:1,weight:1,damage:20,charge:1,kind:'rammer',name:`P${i+1}`},...values});
const match=(values={})=>({bots:[pilot(0),pilot(1)],stats:[0,1].map(()=>({actions:0,hits:0,damage:0,control:0,pickups:0,bestCombo:0})),pickups:[],roundBase:[0,1].map(()=>({damage:0,hits:0,control:0})),round:1,simTime:0,timer:90,trainingMoved:false,pressed:new Set(),config:{mode:'local'},...values});
const arena={obstacles:[]};

test('active match advances both pilots, statistics and timer through one deterministic step',()=>{
 const state=match(),controls=[];
 const events=advanceActiveMatch(state,1/60,{arena,getControls:bot=>{controls.push(bot.i);return {throttle:bot.i?0:1,turn:0,action:false,recover:false,boost:false}}});
 assert.deepEqual(controls,[0,1]);assert.equal(state.simTime,1/60);assert.equal(state.timer,90-1/60);
 assert.ok(state.bots[0].z>0);assert.equal(state.stats[0].control,0);assert.equal(events.pilots.length,2);assert.equal(events.winner,null);
});

test('active match applies a pickup once and returns a presentation event',()=>{
 const state=match({bots:[pilot(0,{x:-4.4,hp:50}),pilot(1)],pickups:[{x:-4.4,z:0,type:{id:'repair',name:'Reparación',short:'+22 HP',respawn:10,duration:0},cooldown:0}]});
 const events=advanceActiveMatch(state,1/60,{arena,getControls:()=>({throttle:0,turn:0,action:false,recover:false,boost:false})});
 assert.equal(state.bots[0].hp,72);assert.equal(state.bots[0].collected,1);assert.equal(state.stats[0].pickups,1);
 assert.equal(state.pickups[0].cooldown,10);assert.deepEqual(events.pickups.map(({pilotIndex,x,z})=>({pilotIndex,x,z})),[{pilotIndex:0,x:-4.4,z:0}]);
});

test('active collision resolves combat and snapshots both sides for the renderer',()=>{
 const attacker=pilot(0,{x:-.5,face:Math.PI/2,charge:.8,actionHeld:true,m:{hp:100,speed:5,scale:1,weight:1,damage:20,charge:1,kind:'rammer',name:'P1'}});
 const target=pilot(1,{x:.5,face:-Math.PI/2,charge:.8,actionHeld:true,m:{hp:100,speed:5,scale:1,weight:1,damage:20,charge:1,kind:'rammer',name:'P2'}});
 const state=match({bots:[attacker,target]});
 const events=advanceActiveMatch(state,1/60,{arena,getControls:()=>({throttle:0,turn:0,action:true,recover:false,boost:false})});
 assert.equal(state.stats[0].hits,1);assert.equal(state.stats[1].hits,1);assert.equal(state.bots[0].hp,80);assert.equal(state.bots[1].hp,80);
 assert.equal(events.impacts.length,2);assert.deepEqual(events.impacts.map(x=>x.hitCount),[1,1]);assert.equal(events.winner,null);
});

test('training knockout reset restores a complete pilot and reconciles physics once',()=>{
 const state=match({bots:[pilot(0,{hp:0,damageStage:3,energy:0,flipTimer:2,x:1,buffs:{shield:2,charge:1,nitro:3}}),pilot(1)]}),calls=[];
 resetTrainingPilots(state,[0],{reconcile:bots=>calls.push(bots)});
 const restored=state.bots[0];assert.equal(restored.hp,100);assert.equal(restored.damageStage,0);assert.equal(restored.energy,100);assert.deepEqual(restored.buffs,{shield:0,charge:0,nitro:0});
 assert.equal(restored.x,-5.7);assert.equal(restored.flipTimer,0);assert.equal(calls.length,1);assert.equal(calls[0],state.bots);
});

test('active match announces the surge transition and gives both pilots matching recharge',()=>{
 const state=match({simTime:21.99,bots:[pilot(0,{energy:0}),pilot(1,{energy:0})]});
 const events=advanceActiveMatch(state,.02,{arena,getControls:()=>({throttle:0,turn:0,action:false,recover:false,boost:false})});
 assert.equal(state.arenaSurge.phase,'active');assert.deepEqual(events.surgeChanged,{phase:'active',cycle:0,energyMultiplier:1.6});
 assert.ok(state.bots.every(bot=>bot.energy>0.19));
 const steady=advanceActiveMatch(state,.02,{arena,getControls:()=>({throttle:0,turn:0,action:false,recover:false,boost:false})});
 assert.equal(steady.surgeChanged,null);
});


test('Kestrel sends a travelling pulse that hits at range or stops at a wall', () => {
  function run(obstacles) {
    const firing = pilot(0, { x: 0, z: -3, charge: .98 });
    firing.m.kind = 'cannon';
    const state = match({ bots: [firing, pilot(1, { x: 0, z: 2.3 })] });
    const step = () => advanceActiveMatch(state, 1 / 60, {
      arena: { obstacles },
      getControls: bot => ({ throttle: 0, turn: 0, action: bot.i === 0, recover: false, boost: false }),
    });
    const release = step();
    assert.equal(release.impacts.length, 0);
    assert.deepEqual(release.launches, [{ pilotIndex: 0, kind: 'cannon' }]);
    assert.equal(state.projectiles[0].kind, 'cannon');
    for (let i = 0; i < 43; i++) step();
    return state.bots[1].hp;
  }
  assert.equal(run([]), 88);
  assert.equal(run([[0, 0, 2, .8]]), 100);
});
