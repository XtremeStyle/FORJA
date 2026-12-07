import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { resolveBotCollision } = await loadArenaModule('collision-core');

const bot=(x,values={})=>({x,y:0,z:0,vx:0,vz:0,m:{scale:1,weight:1},...values});

test('overlap correction separates chassis and applies the existing bounded normal impulse',()=>{
 const a=bot(0,{vx:2}),b=bot(1);
 assert.deepEqual(resolveBotCollision(a,b),{nx:1,nz:0});
 assert.ok(Math.abs((b.x-a.x)-2.04)<1e-12);
 assert.equal(a.vx,.7);assert.equal(b.vx,1.3);
});

test('touching robots do not receive a positional or velocity correction',()=>{
 const a=bot(0),b=bot(2.04,{vx:1});
 assert.deepEqual(resolveBotCollision(a,b),{nx:1,nz:0});
 assert.equal(a.x,0);assert.equal(b.x,2.04);assert.equal(b.vx,1);
});

test('distant and vertically separated chassis remain untouched',()=>{
 const a=bot(0),far=bot(2.1),high=bot(1,{y:.651});
 assert.equal(resolveBotCollision(a,far),null);
 assert.equal(resolveBotCollision(a,high),null);
 assert.equal(a.x,0);assert.equal(far.x,2.1);assert.equal(high.x,1);
});

test('coincident chassis use a stable finite fallback normal',()=>{
 const a=bot(0),b=bot(0);
 assert.deepEqual(resolveBotCollision(a,b),{nx:1,nz:0});
 assert.ok(Number.isFinite(a.x)&&Number.isFinite(b.x));
 assert.ok(Math.abs(b.x-a.x-2.04)<1e-12);
});
