import test from 'node:test';
import assert from 'node:assert/strict';
import {ReplayBuffer,replayFrame} from '../../frontend/public/legacy/replay.js';
import {Game} from '../../frontend/public/legacy/engine.js';
import {MECHS,POWERUPS} from '../../frontend/public/legacy/data.js';
function mockGame(){return {round:1,simTime:0,timer:90,score:[0,0],bots:[0,1].map(i=>({i,m:MECHS[i],x:i,y:0,z:0,face:0,wheel:0,hp:MECHS[i].hp,damageStage:0,buffs:{shield:0},color:[1,0,0],team:[0,1,0]})),pickups:[{x:0,z:0,type:POWERUPS[0],cooldown:0}],particles:[],stats:[{damage:0},{damage:0}]}}
function feed(b,g,n,hit=-1,amount=20){for(let i=0;i<n;i++){g.simTime+=.1;g.bots[0].x+=.02;if(i===hit)g.stats[0].damage+=amount;b.observe(g)}}
test('sampling remains bounded even in unlimited training',()=>{const b=new ReplayBuffer(),g=mockGame();feed(b,g,3000);assert.equal(b.frames.length,80);assert(b.clip().duration<=8);assert.equal(b.clip().damage,0)});
test('snapshot does not share mutable bot, power or particle fields',()=>{const b=new ReplayBuffer(),g=mockGame();g.particles=[{x:1,color:[1,1,1]}];b.observe(g);g.bots[0].x=9;g.bots[0].buffs.shield=5;g.bots[0].color[0]=0;g.pickups[0].cooldown=8;g.particles[0].color[0]=0;const f=b.frames[0];assert.equal(f.bots[0].x,0);assert.equal(f.bots[0].buffs.shield,0);assert.equal(f.bots[0].color[0],1);assert.equal(f.pickups[0].cooldown,0);assert.equal(f.particles[0].color[0],1)});
test('strongest recorded impact retains context after later rounds',()=>{const b=new ReplayBuffer(),g=mockGame();feed(b,g,60,30,20);g.round=2;g.simTime=0;b.beginRound(2,20);feed(b,g,100,40,12);const c=b.clip();assert.equal(c.round,1);assert.equal(c.damage,20);assert(c.impactAt>0);assert(c.duration<=5.1);assert(c.frames.every(f=>f.round===1));assert(c.frames.at(-1).time>c.frames[0].time+c.impactAt)});
test('greater impact replaces highlight, not old round footage',()=>{const b=new ReplayBuffer(),g=mockGame();feed(b,g,40,20,12);g.round=2;g.simTime=0;b.beginRound(2,12);feed(b,g,50,20,20);assert.equal(b.clip().round,2);assert.equal(b.clip().damage,20)});
test('interpolated positions and shortest angle, clamp boundaries',()=>{const b=new ReplayBuffer(),g=mockGame();g.bots[0].face=Math.PI-.1;b.observe(g);g.simTime=.1;g.bots[0].x=2;g.bots[0].face=-Math.PI+.1;b.observe(g);const c=b.clip(),m=replayFrame(c,.05);assert.equal(m.bots[0].x,1);assert(Math.abs(m.bots[0].face-Math.PI)<1e-6);assert.equal(replayFrame(c,-1).bots[0].x,0);assert.equal(replayFrame(c,9).bots[0].x,2);assert.equal(replayFrame(c,NaN).bots[0].x,0)});
test('pause cancels scheduling and resume resets the clock and schedules exactly once',()=>{let next=0,resets=0,cancelled=[];globalThis.requestAnimationFrame=()=>++next;globalThis.cancelAnimationFrame=id=>cancelled.push(id);try{const g=Object.create(Game.prototype);Object.assign(g,{pause:false,keys:new Set(),pressed:new Set(),clock:{reset(){resets++}},config:{},audio:{start(){},setPaused(){}},raf:9,loop(){}});g.setPaused(true);assert.equal(g.raf,0);assert.deepEqual(cancelled,[9]);g.setPaused(false);assert.equal(resets,2);assert.equal(g.raf,1);g.setPaused(false);assert.equal(next,1);g.setPaused(true);assert.equal(g.raf,0);assert.equal(resets,4)}finally{delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame}});
test('empty and duplicate timestamps never create invalid clip',()=>{const b=new ReplayBuffer(),g=mockGame();assert.equal(b.clip(),null);b.observe(g);b.observe(g,true);assert.equal(b.frames.length,1);assert.equal(b.clip(),null)});

test('replay captures the fired pulse independently from live match state', () => {
 const buffer = new ReplayBuffer();
 const game = mockGame();
 game.projectiles = [{ owner: 0, kind: 'cannon', x: 3, z: 0, vx: 11, vz: 0, remaining: .4 }];
 buffer.observe(game);
 game.projectiles[0].x = 9;
 game.projectiles.pop();
 game.simTime = .1;
 buffer.observe(game);
 const clip = buffer.clip();
 assert.equal(replayFrame(clip, 0).projectiles[0].x, 3);
 assert.deepEqual(replayFrame(clip, .1).projectiles, []);
});
