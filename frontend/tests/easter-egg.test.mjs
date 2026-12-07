import test from 'node:test';import assert from 'node:assert/strict';
import {createEasterEggState,feedEasterEggKey,EASTER_EGG_SEQUENCE,EASTER_EGG_MESSAGE} from '../public/arena/easter-egg.js';

test('factory code fires only on the exact ordered phrase',()=>{
 let state=createEasterEggState();
 for(const key of ['KeyG','KeyX','KeyH','KeyO','KeyS','KeyT'])state=feedEasterEggKey(state,key);
 assert.equal(state.fired,false);
 state=feedEasterEggKey(state,'KeyH');
 for(const key of ['KeyH','KeyO','KeyS','KeyT'])state=feedEasterEggKey(state,key);
 assert.equal(state.fired,false);
 let accepted=createEasterEggState();
 for(const key of ['KeyG','KeyH','KeyO','KeyS','KeyT'])accepted=feedEasterEggKey(accepted,key);
 assert.equal(accepted.fired,true);
});

test('factory code resets after firing and stays silent afterwards',()=>{
 let state=createEasterEggState();
 for(const key of ['KeyG','KeyH','KeyO','KeyS','KeyT'])state=feedEasterEggKey(state,key);
 assert.equal(state.fired,true);assert.equal(state.position,0);
 state=feedEasterEggKey(state,'KeyG');
 assert.equal(state.fired,false);assert.equal(state.position,1);
});

test('factory code ignores unrelated keys and restarts on mismatch',()=>{
 let state=createEasterEggState();
 state=feedEasterEggKey(state,'KeyG');state=feedEasterEggKey(state,'KeyZ');
 assert.equal(state.position,0);
 state=feedEasterEggKey(state,'KeyT');
 assert.equal(state.position,0);
});

test('factory code constants describe the fictional prototype',()=>{
 assert.equal(EASTER_EGG_SEQUENCE.join(''),'GHOST');
 assert.equal(EASTER_EGG_MESSAGE,'CÓDIGO DE FÁBRICA: MODO GHOST ACTIVADO');
});
