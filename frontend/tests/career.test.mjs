import test from 'node:test';import assert from 'node:assert/strict';import {MISSIONS,publicMissions,validCareer,missionState} from '../public/career/model.js';import {CHALLENGES} from '../public/academy/challenges.js';
const snapshot=()=>({xp:0,level:1,completed:0,total:CHALLENGES.length,missions:publicMissions()});
test('four unique public cosmetic missions',()=>assert.equal(new Set(MISSIONS.map(m=>m.id)).size,4));
test('guest never appears to own reward',()=>assert.equal(missionState({claimed:true,eligible:true},false),'guest'));
test('valid initial server snapshot',()=>assert.ok(validCareer(snapshot())));
test('rejected duplicated mission IDs',()=>{const s=snapshot();s.missions[1]=s.missions[0];assert.equal(validCareer(s),false)});
test('rejected claimed but ineligible',()=>{const s=snapshot();s.missions[0].claimed=true;assert.equal(validCareer(s),false)});
test('status changes with server state',()=>{assert.equal(missionState({eligible:false},true),'locked');assert.equal(missionState({eligible:true},true),'ready');assert.equal(missionState({eligible:true,claimed:true},true),'claimed')});
test('malformed counters rejected',()=>assert.equal(validCareer({...snapshot(),completed:7}),false));
