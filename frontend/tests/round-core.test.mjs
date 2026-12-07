import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { advanceInactivePhase, isChampionshipComplete, resolveMatchWinner, resolveRoundWinner } = await loadArenaModule('round-core');

const bot=(i,hp=100,max=100)=>({i,hp,m:{hp:max}});
const stats=(values={})=>[{damage:0,hits:0,control:0},{damage:0,hits:0,control:0}].map((s,i)=>({...s,...(values[i]||{})}));

test('round winner gives knockout priority, then compares capped performance points',()=>{
 const base=stats(),a=bot(0),b=bot(1);
 assert.equal(resolveRoundWinner(bot(0,0),b,stats(),base),1);
 assert.equal(resolveRoundWinner(a,bot(1,0),stats(),base),0);
 assert.equal(resolveRoundWinner(a,b,stats({0:{damage:50},1:{damage:30}}),base),0);
 assert.equal(resolveRoundWinner(a,b,stats(),base),-1);
});

test('round performance uses the opponent chassis health and caps each scoring category',()=>{
 const a=bot(0,100,100),b=bot(1,100,200),base=stats();
 const capped=stats({0:{damage:400,hits:40,control:160}});
 assert.equal(resolveRoundWinner(a,b,capped,base),0);
 assert.equal(resolveRoundWinner(a,b,stats({0:{damage:10},1:{damage:20}}),base),1);
});

test('championship completes at two wins or the third round and resolves ties',()=>{
 assert.equal(isChampionshipComplete([2,0],1),true);
 assert.equal(isChampionshipComplete([1,1],3),true);
 assert.equal(isChampionshipComplete([1,1],2),false);
 assert.equal(resolveMatchWinner([2,1]),0);
 assert.equal(resolveMatchWinner([1,2]),1);
 assert.equal(resolveMatchWinner([1,1]),-1);
});

test('countdown announces only changed labels and enters active phase at zero',()=>{
 assert.deepEqual(advanceInactivePhase({phase:'countdown',phaseTime:1.01,lastAnnouncement:'2'},.02),{phase:'countdown',phaseTime:.99,announcement:'1',enteredActive:false});
 assert.deepEqual(advanceInactivePhase({phase:'countdown',phaseTime:.8,lastAnnouncement:'1'},.1),{phase:'countdown',phaseTime:.7000000000000001,announcement:null,enteredActive:false});
 assert.deepEqual(advanceInactivePhase({phase:'countdown',phaseTime:.01,lastAnnouncement:'1'},1/60),{phase:'active',phaseTime:.01-1/60,announcement:'¡COMBATE!',enteredActive:true});
});

test('intermission expiry is separate from the next-round or finish decision',()=>{
 assert.deepEqual(advanceInactivePhase({phase:'between',phaseTime:.01},1/60),{phase:'between',phaseTime:.01-1/60,expired:true});
 assert.deepEqual(advanceInactivePhase({phase:'between',phaseTime:2},.5),{phase:'between',phaseTime:1.5,expired:false});
 assert.equal(advanceInactivePhase({phase:'active',phaseTime:0},1/60),null);
});
