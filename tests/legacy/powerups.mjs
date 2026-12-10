import assert from 'node:assert/strict';
import {Game} from '../../frontend/public/legacy/engine.js';
import {GameCore,GAME_CORE_STATE_FIELDS} from '../../frontend/public/legacy/game-core.js';
import {ArenaAIPolicy} from '../../frontend/public/legacy/ai-policy.js';
import {ARENAS,POWERUPS,AI_LEVELS,CONTROL_GUIDE} from '../../frontend/public/legacy/data.js';
const step=1/60;
function newGame(mode='local',difficulty='normal'){
 const g=Object.create(Game.prototype);let events=[],skills=[];
 Object.assign(g,{config:{mode,mechs:[0,0],arena:0,difficulty,effects:true,motion:false},core:new GameCore(mode),aiPolicy:new ArenaAIPolicy(difficulty),arena:ARENAS[0],score:[0,0],stats:[0,1].map(()=>({actions:0,hits:0,damage:0,control:0,pickups:0,bestCombo:0})),round:1,t:0,shared:true,keys:new Set(),pressed:new Set(),gamepads:[],audio:{play(){}},callbacks:{announce(){},feed(){},hud(){},powerEvent:e=>e&&events.push(e),skill:e=>e&&skills.push(e),finish(){}},particles:[],end:false,shake:0});
 for(const field of GAME_CORE_STATE_FIELDS)Object.defineProperty(g,field,{enumerable:true,get:()=>g.core.state[field],set:value=>{g.core.state[field]=value}});
 g.stats=[0,1].map(()=>({actions:0,hits:0,damage:0,control:0,pickups:0,bestCombo:0}));
 g.resetRound();g.phase='active';return {g,events,skills};
}
const {g,events,skills}=newGame();let [a,b]=g.bots;
assert.equal(new Set(POWERUPS.map(p=>p.color)).size,6);assert.equal(new Set(POWERUPS.map(p=>p.icon)).size,6);assert.equal(g.pickups.length,6);
const pad=id=>g.pickups.find(p=>p.type.id===id);
const move=(bot,p)=>{bot.x=p.x;bot.z=p.z;bot.y=0;bot.flipTimer=0;};
move(a,pad('repair'));g.updatePowerups(step);assert.equal(a.collected,0);a.hp=a.m.hp-10;g.updatePowerups(step);assert.equal(a.hp,a.m.hp);assert.equal(a.collected,1);assert.equal(pad('repair').cooldown,15);a.hp=40;g.updatePowerups(1);assert.equal(a.hp,40);g.updatePowerups(14.1);assert.equal(a.hp,Math.min(a.m.hp,40+Math.round(a.m.hp*.22)));assert.equal(a.collected,2);assert.equal(a.damageStage,2);console.log('PASS: repair cap, disabled at full health, respawn and damage-stage recovery');
move(a,pad('shield'));g.updatePowerups(step);assert.equal(a.buffs.shield,6);assert.equal(pad('shield').cooldown,14);assert.equal(events.at(-1).type.id,'shield');
function contact(attacker,defender){attacker.x=-.9;defender.x=.9;attacker.z=defender.z=0;attacker.face=Math.PI/2;defender.face=-Math.PI/2;attacker.cd=0;attacker.actionHeld=true;attacker.charge=1;defender.actionHeld=false;defender.charge=0;attacker.vx=attacker.vz=defender.vx=defender.vz=0;attacker.flipTimer=defender.flipTimer=0;attacker.y=defender.y=0;g.collide();}
let hp=a.hp;contact(b,a);assert.equal(hp-a.hp,Math.round(b.m.damage*.6));a.flipTimer=0;a.y=0;a.buffs.shield=0;hp=a.hp;contact(b,a);assert.equal(hp-a.hp,b.m.damage);assert.equal(b.combo,2);assert.equal(skills.at(-1).count,2);assert.equal(g.stats[1].bestCombo,2);console.log('PASS: shield mitigation, regular contact damage and skill combo without damage bonus');
move(a,pad('nitro'));a.energy=40;g.updatePowerups(step);assert.equal(a.energy,75);assert.equal(a.buffs.nitro,6);move(a,pad('charge'));g.updatePowerups(step);assert.equal(a.buffs.charge,7);a.charge=b.charge=0;a.flipTimer=b.flipTimer=0;g.keys.add('KeyF');g.keys.add('KeyJ');g.stepBot(a,b,step);g.stepBot(b,a,step);assert(a.charge>b.charge*1.4);g.keys.clear();for(let i=0;i<430;i++)g.stepBot(a,b,step);assert.equal(a.buffs.charge,0);assert.equal(a.buffs.nitro,0);console.log('PASS: energy cap, charge-rate boost and timed expiration');
g.resetRound();[a,b]=g.bots;let p=pad('shield');a.x=b.x=p.x;a.z=b.z=p.z;g.updatePowerups(step);assert.equal(p.cooldown,0);b.x+=.2;g.updatePowerups(step);assert.equal(a.buffs.shield,6);assert.equal(b.buffs.shield,0);g.round++;g.resetRound();assert.equal(g.bots[0].buffs.shield,0);assert(g.pickups.every(p=>p.cooldown===0));assert.notEqual(g.pickups[0].type.id,POWERUPS[0].id);console.log('PASS: simultaneous pickup tie, fair nearest collector, reset and pad rotation');
for(const level of Object.keys(AI_LEVELS)){
 const {g}=newGame('solo',level);let [a,b]=g.bots;a.x=-5;a.z=0;b.x=5;b.z=0;b.face=-Math.PI/2;const c=g.controls(b,a);assert(Object.values(c).every(v=>typeof v==='boolean'||Number.isFinite(v)));assert.equal(g.aiPolicy.nextDecisionAt,AI_LEVELS[level].interval);for(let i=0;i<60*25;i++){g.t+=step;g.update(step);assert(g.bots.every(b=>[b.x,b.z,b.hp,b.charge,b.energy].every(Number.isFinite)));}assert(g.stats[1].actions>0);console.log('PASS: '+level+' AI active simulation, hits='+g.stats[1].hits+', modules='+g.stats[1].pickups);
}
assert(AI_LEVELS.easy.interval>AI_LEVELS.normal.interval&&AI_LEVELS.normal.interval>AI_LEVELS.hard.interval);assert.equal(CONTROL_GUIDE.length,7);console.log('PASS: difficulty cadence and complete control mapping');
// Cosmetic handoff is visual only: it must not mutate the base chassis or P2.
{
 const {g}=newGame();const original={hp:g.bots[0].m.hp,speed:g.bots[0].m.speed,damage:g.bots[0].m.damage,color:[...g.bots[1].color]};g.config.cosmetics=['aurora','factory'];g.resetRound();assert.deepEqual(g.bots[0].color,[0x37/255,0xd9/255,0xb2/255]);assert.deepEqual(g.bots[1].color,original.color);assert.equal(g.bots[0].m.hp,original.hp);assert.equal(g.bots[0].m.speed,original.speed);assert.equal(g.bots[0].m.damage,original.damage);console.log('PASS: workshop paint reaches actual game bot without altering game stats or P2');
}
