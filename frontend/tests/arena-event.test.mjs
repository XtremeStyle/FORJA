import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { arenaSurgeLabel, resolveArenaSurge } = await loadArenaModule('arena-event');
import { Broadcast } from '../public/arena/experience.js';

test('arena surge has a six second warning and a bounded six second energy window',()=>{
 assert.deepEqual(resolveArenaSurge(15.99),{phase:'idle',cycle:0,energyMultiplier:1});
 assert.deepEqual(resolveArenaSurge(16),{phase:'warning',cycle:0,energyMultiplier:1});
 assert.equal(resolveArenaSurge(21.99).phase,'warning');
 assert.deepEqual(resolveArenaSurge(22),{phase:'active',cycle:0,energyMultiplier:1.6});
 assert.equal(resolveArenaSurge(27.99).phase,'active');
 assert.equal(resolveArenaSurge(28).phase,'idle');
 assert.deepEqual(resolveArenaSurge(48),{phase:'warning',cycle:1,energyMultiplier:1});
});

test('training is unaffected and status copy distinguishes warning from active play',()=>{
 assert.deepEqual(resolveArenaSurge(24,{training:true}),{phase:'idle',cycle:-1,energyMultiplier:1});
 assert.equal(arenaSurgeLabel('warning'),'SOBRECARGA · PREPÁRATE');
 assert.equal(arenaSurgeLabel('active'),'SOBRECARGA · ENERGÍA +60%');
 assert.equal(arenaSurgeLabel('idle'),'');
});

test('broadcast announces the event warning through the normal caption and voice path',()=>{
 const calls=[],broadcast=new Broadcast({clock:()=>10,output:(line,options)=>calls.push({line,options})});
 assert.equal(broadcast.emit('arenaWarning'),true);
 assert.deepEqual(calls,[{line:'Sobrecarga de arena en seis segundos. Prepara tu siguiente impulso.',options:{priority:true,kind:'arenaWarning',voiceLine:'Sobrecarga de arena en seis segundos.'}}]);
 assert.equal(broadcast.emit('arenaWarning'),false);
});

test('thermal lock emits a high priority cockpit warning for either pilot',()=>{
 const calls=[],broadcast=new Broadcast({clock:()=>10,output:(line,options)=>calls.push({line,options})});
 assert.equal(broadcast.emit('overheat',{player:1,overheated:true}),true);
 assert.equal(calls[0].line,'Piloto 2: temperatura crítica. El turbo se bloquea mientras enfría.');
 assert.equal(calls[0].options.priority,true);
 assert.equal(broadcast.emit('overheat',{player:3,overheated:true}),false);
});
