import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { GameCore } = await loadArenaModule('game-core');

const pilot=(i,values={})=>({i,x:i?-2:2,y:0,z:0,vx:0,vy:0,vz:0,face:i?Math.PI:0,wheel:0,flip:0,roll:0,flipTimer:0,recover:0,fxClock:1,damageStage:0,cd:0,active:0,hit:0,impactFlash:0,combo:0,comboTime:0,charge:0,spinAngle:0,boostHeld:false,actionHeld:false,hp:100,energy:100,heat:0,overheated:false,buffs:{shield:0,charge:0,nitro:0},collected:0,m:{hp:100,speed:5,scale:1,weight:1,damage:20,charge:1,kind:'rammer',name:`P${i+1}`},...values});
const state=(values={})=>({
 config:{mode:'local'},bots:[pilot(0),pilot(1)],score:[0,0],stats:[0,1].map(()=>({actions:0,hits:0,damage:0,control:0,pickups:0,bestCombo:0})),round:1,
 roundBase:[0,1].map(()=>({damage:0,hits:0,control:0})),phase:'active',phaseTime:0,lastAnnouncement:'',announceTime:0,end:false,
 simTime:0,timer:90,trainingMoved:false,arenaSurge:{phase:'idle',cycle:0,energyMultiplier:1},pickups:[],pressed:new Set(),...values
});
const arena={obstacles:[]};
const controls=()=>({throttle:0,turn:0,action:false,recover:false,boost:false});

test('GameCore advances countdown and opens the active phase with a timed announcement',()=>{
 const core=new GameCore('local');Object.assign(core.state,state({phase:'countdown',phaseTime:2.1,lastAnnouncement:'3'}));
 const tick=core.advance(1,{arena,getControls:controls});
 assert.equal(tick.kind,'phase');assert.equal(tick.announcement,'2');assert.equal(core.state.phase,'countdown');assert.equal(core.state.pressed.size,0);
 const go=core.advance(1.2,{arena,getControls:controls});
 assert.equal(go.kind,'phase');assert.equal(go.enteredActive,true);assert.equal(core.state.phase,'active');assert.equal(core.state.announceTime,.8);
});

test('GameCore distinguishes a new round from a finished championship',()=>{
 const core=new GameCore('local');Object.assign(core.state,state({phase:'between',phaseTime:.01,round:1}));
 assert.deepEqual(core.advance(.02,{arena,getControls:controls}),{kind:'next-round',phaseBefore:'between'});
 core.state.phase='between';core.state.phaseTime=.01;core.state.score[0]=2;
 const end=core.advance(.02,{arena,getControls:controls});
 assert.equal(end.kind,'finish');assert.deepEqual(end.result.score,[2,0]);assert.equal(end.result.winner,0);assert.equal(core.state.end,true);
 assert.deepEqual(core.advance(1,{arena,getControls:controls}),{kind:'ended'});
});

test('active frame advances simulation through GameCore without renderer ports',()=>{
 const core=new GameCore('local');Object.assign(core.state,state({announceTime:.01}));
 const frame=core.advance(1/60,{arena,getControls:controls});
 assert.equal(frame.kind,'active');assert.equal(core.state.simTime,1/60);assert.equal(core.state.timer,90-1/60);
 assert.equal(frame.events.pilots.length,2);assert.equal(frame.announcementCleared,true);
});

test('round completion updates score and intermission in the core exactly once',()=>{
 const core=new GameCore('local');Object.assign(core.state,state());
 assert.equal(core.completeRound(1),true);assert.deepEqual(core.state.score,[0,1]);assert.equal(core.state.phase,'between');assert.equal(core.state.phaseTime,3);
 assert.equal(core.completeRound(0),false);assert.deepEqual(core.state.score,[0,1]);
});
