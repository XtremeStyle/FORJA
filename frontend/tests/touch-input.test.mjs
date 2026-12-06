import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_TOUCH_SETTINGS,TouchInput,joystick,normalizeTouchSettings} from '../public/arena/input.js';

test('touch settings accept only supported layouts and clamp numeric controls',()=>{
 assert.deepEqual(normalizeTouchSettings({layout:'left',style:'floating',sensitivity:9,deadzone:0,size:.1,opacity:4}),{layout:'left',style:'floating',sensitivity:1.5,deadzone:.05,size:.8,opacity:1});
 assert.deepEqual(normalizeTouchSettings({layout:'ambidextrous',style:'teleport',sensitivity:NaN}),DEFAULT_TOUCH_SETTINGS);
});
test('joystick deadzone is quiet and sensitivity preserves the normalized output bound',()=>{
 assert.deepEqual(joystick(2,2,20,.16),{throttle:0,turn:0,x:0,y:0});
 const normal=joystick(0,-5,10,.1,1),sensitive=joystick(0,-5,10,.1,1.5),full=joystick(0,-20,10,.1,1.5);
 assert.ok(sensitive.throttle>normal.throttle);assert.equal(full.throttle,1);assert.equal(full.turn,0);
});
test('independent fingers can steer, hold a mechanism and boost simultaneously',()=>{
 const input=new TouchInput();
 assert.equal(input.claim(11,0,'stick'),true);assert.equal(input.claim(12,0,'action'),true);assert.equal(input.claim(13,0,'boost'),true);
 input.move(11,0,-16,20);assert.ok(input.get(0).throttle>0);assert.deepEqual(input.get(0),{throttle:input.get(0).throttle,turn:0,action:true,boost:true,recover:false});
 input.release(12);assert.equal(input.get(0).action,false);assert.ok(input.get(0).throttle>0);assert.equal(input.get(0).boost,true);
 input.release(13);input.release(11);assert.deepEqual(input.get(0),{throttle:0,turn:0,action:false,boost:false,recover:false});
});
test('a control cannot be claimed by two fingers and one player cannot affect the other',()=>{
 const input=new TouchInput();assert.equal(input.claim(1,0,'action'),true);assert.equal(input.claim(2,0,'action'),false);assert.equal(input.claim(2,1,'action'),true);assert.equal(input.claim(3,4,'boost'),false);
 input.clear();assert.equal(input.owners.size,0);assert.deepEqual(input.get(0),input.empty());assert.deepEqual(input.get(1),input.empty());
});
test('reconfiguring sensitivity and deadzone applies to the next joystick sample',()=>{
 const input=new TouchInput({sensitivity:1.5,deadzone:.05});input.claim('stick',0,'stick');input.move('stick',0,-5,10);assert.ok(input.get(0).throttle>0.5);
 input.configure({sensitivity:.5,deadzone:.35});input.move('stick',0,-3,10);assert.equal(input.get(0).throttle,0);
});
