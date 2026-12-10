import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { applyMeleeContact, damageLevel, resolveMeleeImpact, selectMeleeContacts } = await loadArenaModule('combat-core');

const bot=(values={})=>({hp:100,damageStage:0,flipTimer:0,buffs:{shield:0},m:{hp:100,damage:20,kind:'rammer'},...values});

test('damage stages preserve strict threshold boundaries and knockout stage',()=>{
 const target=bot();
 assert.equal(damageLevel({...target,hp:82}),0);
 assert.equal(damageLevel({...target,hp:81.99}),1);
 assert.equal(damageLevel({...target,hp:60}),1);
 assert.equal(damageLevel({...target,hp:59.99}),2);
 assert.equal(damageLevel({...target,hp:30}),2);
 assert.equal(damageLevel({...target,hp:29.99}),3);
 assert.equal(damageLevel({...target,hp:0}),3);
});

test('impact applies the shield multiplier, capped damage and stage transition',()=>{
 const outcome=resolveMeleeImpact(bot(),bot({hp:40,damageStage:1,buffs:{shield:1}}));
 assert.deepEqual(outcome,{damage:12,hp:28,stage:3,stageChanged:true,flipDuration:0,verticalImpulse:0,heavy:true});
});

test('flippers always cause the existing launch and heavy hit response',()=>{
 const outcome=resolveMeleeImpact(bot({m:{damage:12,kind:'flipper'}}),bot());
 assert.equal(outcome.damage,12);
 assert.equal(outcome.flipDuration,2.4);
 assert.equal(outcome.verticalImpulse,4.1);
 assert.equal(outcome.heavy,true);
});

test('rammer knockdown cadence uses hits before the current impact',()=>{
 const attacker=bot({m:{damage:10,kind:'rammer'}}),defender=bot({hp:39});
 assert.equal(resolveMeleeImpact(attacker,defender,1).flipDuration,0);
 assert.equal(resolveMeleeImpact(attacker,defender,2).flipDuration,1.9);
 assert.equal(resolveMeleeImpact(attacker,defender,2).verticalImpulse,2.5);
});

const pilot=(i,values={})=>({i,x:i?0:0,y:0,z:i?1:0,face:i?Math.PI:0,hp:100,flipTimer:0,cd:0,charge:.75,actionHeld:true,...values});

test('contact selects only charged pilots facing within the existing arc',()=>{
 const a=pilot(0),b=pilot(1);
 assert.deepEqual(selectMeleeContacts(a,b),[[a,b,1],[b,a,-1]]);
 assert.deepEqual(selectMeleeContacts(a,pilot(1,{x:Math.sin(1.31),z:Math.cos(1.31)})),[]);
});

test('KO, overturn, cooldown and uncharged action suppress each pilot independently',()=>{
 assert.deepEqual(selectMeleeContacts(pilot(0,{cd:.01}),pilot(1,{cd:.01})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{charge:.749}),pilot(1,{charge:.749})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{flipTimer:.01}),pilot(1,{flipTimer:.01})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{hp:0}),pilot(1,{hp:0})),[]);
 assert.deepEqual(selectMeleeContacts(pilot(0,{actionHeld:false}),pilot(1,{actionHeld:false})),[]);
 const attacker=pilot(1),cooling=pilot(0,{cd:.01});
 assert.deepEqual(selectMeleeContacts(cooling,attacker),[[attacker,cooling,-1]]);
});

const stateful=(i,values={})=>({i,vx:0,vy:0,vz:0,charge:.8,cd:0,active:0,roll:0,hit:0,impactFlash:0,combo:0,comboTime:0,...bot(),...values});

test('rammer contact trades longer cooldown for its stronger straight impulse',()=>{
 const attacker=stateful(0),defender=stateful(1),stats=[{hits:0,damage:0,bestCombo:0},{hits:0,damage:0,bestCombo:0}];
 const result=applyMeleeContact(attacker,defender,stats,0,{nx:1,nz:0},1);
 assert.equal(defender.hp,80);assert.equal(defender.vx,6.2);assert.equal(attacker.vx,-1.3);
 assert.equal(attacker.charge,0);assert.equal(attacker.cd,1.05);assert.equal(attacker.active,1);
 assert.equal(defender.hit,.25);assert.equal(defender.impactFlash,.5);assert.equal(defender.roll,.23);
 assert.equal(stats[0].hits,1);assert.equal(stats[0].damage,20);assert.equal(attacker.combo,1);assert.equal(attacker.comboTime,10);
 assert.equal(result.skillTriggered,false);assert.equal(result.oldStage,0);
});

test('flipper contacts set launch state and combo events use prior combo time',()=>{
 const attacker=stateful(0,{m:{damage:12,kind:'flipper'},combo:1,comboTime:4}),defender=stateful(1),stats=[{hits:2,damage:12,bestCombo:1},{hits:0,damage:0,bestCombo:0}];
 const result=applyMeleeContact(attacker,defender,stats,2,{nx:0,nz:1},-1);
 assert.equal(defender.vy,4.1);assert.equal(defender.flipTimer,2.4);assert.equal(defender.vz,-3.8);
 assert.equal(attacker.combo,2);assert.equal(stats[0].bestCombo,2);assert.equal(result.skillTriggered,true);
});

test('new weapon mechs resolve heavy impacts by damage and keep flippers exclusive',()=>{
 const cannon=bot({m:{damage:22,kind:'cannon'}});
 const cannonOutcome=resolveMeleeImpact(cannon,bot({hp:60}));
 assert.equal(cannonOutcome.damage,22);assert.equal(cannonOutcome.heavy,true);
 assert.equal(cannonOutcome.flipDuration,0);assert.equal(cannonOutcome.verticalImpulse,0);
 const brawler=bot({m:{damage:16,kind:'brawler'}});
 const brawlerOutcome=resolveMeleeImpact(brawler,bot({hp:100}));
 assert.equal(brawlerOutcome.damage,16);assert.equal(brawlerOutcome.heavy,false);
 assert.equal(brawlerOutcome.flipDuration,0);assert.equal(brawlerOutcome.verticalImpulse,0);
});

test('guided missile follows the heavy impact rules by damage threshold',()=>{
 const missile=bot({m:{damage:20,kind:'missile'}});
 const outcome=resolveMeleeImpact(missile,bot({hp:50}));
 assert.equal(outcome.damage,20);assert.equal(outcome.heavy,true);assert.equal(outcome.flipDuration,0);
});


test('Céfiro lifts for less time while the horizontal bar throws sideways', () => {
 const target = stateful(1);
 const scaled = resolveMeleeImpact(bot({ m: { damage: 15, kind: 'flipper', id: 'cefiro' } }), target);
 assert.equal(scaled.flipDuration, .56);
 assert.equal(scaled.verticalImpulse, 1.4);
 const stats = [{ hits: 0, damage: 0 }, { hits: 0, damage: 0 }];
 applyMeleeContact(stateful(0, { m: { damage: 15, kind: 'horizontal' } }), target, stats, 0, { nx: 1, nz: 0 }, 1);
 assert.equal(target.vx, 3.8);
 assert.equal(target.vz, 2.6);
});
