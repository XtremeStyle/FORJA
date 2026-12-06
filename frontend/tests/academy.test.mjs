import test from 'node:test';import assert from 'node:assert/strict';import {CHALLENGES,simulate} from '../public/academy/challenges.js';
const solutions=['R,F,F,L,F,F,F','R,F,F,F,F,F,L,F,F,F,F,F','L,F,F,F,R,F,L,F,F,R,F,F','B3,F,E,B3,F,E,R,B3,F,E','B3,C,E,B3,C,E'];
CHALLENGES.forEach((c,i)=>test(`catalog puzzle ${c.id} has a valid bounded solution`,()=>{assert.equal(simulate(c,solutions[i].split(',')).ok,true)}));
test('collision rejects and does not move through a wall',()=>{const c=CHALLENGES[0];const result=simulate(c,['F','F','F']);assert.equal(result.ok,false);assert.equal(result.reason,'collision');assert.equal(result.frames.at(-1).y,2)});
test('unknown instruction, empty and instruction budget rejected',()=>{const c=CHALLENGES[0];assert.equal(simulate(c,['eval']).reason,'invalid');assert.equal(simulate(c,[]).reason,'invalid');assert.equal(simulate(c,Array(13).fill('F')).reason,'invalid')});
test('unfinished route is not completion',()=>assert.equal(simulate(CHALLENGES[0],['R']).reason,'unfinished'));
