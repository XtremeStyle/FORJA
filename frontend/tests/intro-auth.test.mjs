import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldPlayIntro, INTRO_DURATION_MS } from '../src/app/shared/intro.js';
import { authErrorMessage, AUTH_UNAVAILABLE, AUTH_WAIT_HINT_MS } from '../src/app/core/auth-feedback.js';
const base = {seen:false,reducedMotion:false,supported:true,visible:true};
test('opening plays on the first visible supported visit',()=>assert.equal(shouldPlayIntro(base),true));
for(const [key,value] of [['seen',true],['reducedMotion',true],['supported',false],['visible',false]]){
  test('opening does not block when '+key+'='+value,()=>assert.equal(shouldPlayIntro({...base,[key]:value}),false));
}
test('opening lasts below three seconds',()=>assert.ok(INTRO_DURATION_MS>0&&INTRO_DURATION_MS<=3000));
test('cold start message appears before request timeout',()=>assert.ok(AUTH_WAIT_HINT_MS<10000));
test('rate limit has human-readable feedback',()=>assert.match(authErrorMessage(429,'internal details'),/Demasiados intentos/));
test('client error retains server validation',()=>assert.equal(authErrorMessage(409,'Identificador ocupado'),'Identificador ocupado'));
test('server and network failures do not expose internals',()=>{assert.equal(authErrorMessage(503,'stack trace'),AUTH_UNAVAILABLE);assert.equal(authErrorMessage(0),AUTH_UNAVAILABLE);});
