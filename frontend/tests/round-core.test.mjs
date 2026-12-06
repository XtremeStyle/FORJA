import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isChampionshipComplete, resolveMatchWinner, resolveRoundWinner } from '../public/legacy/round-core.js';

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
