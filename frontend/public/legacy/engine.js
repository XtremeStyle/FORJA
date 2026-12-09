import {pactTactics} from './pact-boss.js';
import {ReplayBuffer} from './replay.js';
import {AudioFX,SOUND_CUES} from './audio.js';
import {MECHS,ARENAS,POWERUPS} from './data.js';
import {cosmeticColor,tunedMech} from '../workshop/catalog.js';
import {Renderer,robot,arenaGeometry,pose,rgb,clamp} from './render3d.js';
import {FixedStepClock} from './fixed-step.js';
import {ArenaAIPolicy} from './ai-policy.js';
import {stepChassisMotion} from './motion-core.js';
import {damageLevel} from './combat-core.js';
import {applyPowerUp,canCollectPower} from './pickup-core.js';
import {GameCore,GAME_CORE_STATE_FIELDS} from './game-core.js';
import {adaptRenderAdapter,createRenderFrame} from '../arena/render-adapter.js';
import {stepPilotSimulation} from './pilot-simulation.js';
import {advanceReadyPowerups,resolveActiveContacts,resetTrainingPilots} from './match-step.js';
import {arenaSurgeLabel} from './arena-event.js';
import {resolvePlayerControls} from './input-core.js';
const LegacyRenderer=Renderer;
// Resolution controller: changes slowly so the canvas does not reallocate every frame.
export function adaptiveScale(scale,fps,cpu,target=cpu?30:60){const min=cpu?.5:.55,max=1;return fps<target*.85?Math.max(min,Math.round((scale-.1)*100)/100):fps>=target*.96?Math.min(max,Math.round((scale+.05)*100)/100):scale}
const presentationPose=b=>({x:b.x,y:b.y,z:b.z,face:b.face,flip:b.flip,roll:b.roll});
const CTRL=[{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',action:'KeyF',recover:'KeyR',boost:'KeyQ'},{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',action:'KeyJ',recover:'KeyK',boost:'KeyL'}];

export class Game{
 constructor(canvas,config,callbacks){this.r=adaptRenderAdapter(new (config.rendererClass||LegacyRenderer)(canvas));this.canvas=canvas;this.config=config;this.callbacks=callbacks;this.core=new GameCore(config.mode);for(const field of GAME_CORE_STATE_FIELDS)Object.defineProperty(this,field,{enumerable:true,get:()=>this.core.state[field],set:value=>{this.core.state[field]=value}});this.aiPolicy=new ArenaAIPolicy(config.difficulty);this.physics=config.physicsAdapter||null;this.arena=ARENAS[config.arena];this.r.reset();arenaGeometry(this.r,this.arena);this.staticScene={opaque:this.r.opaque,transparent:this.r.transparent};this.r.cacheStatic?.(this.staticScene);this.renderScale=this.r.kind==='CPU 3D'?.65:1;this.drawLast=0;this.perfTime=0;this.perfFrames=0;this.hudClock=0;this.audio=new AudioFX({volume:config.volume??.65,ambience:config.ambience!==false,music:config.music!==false,style:config.campaignBoss?.id==='sombra'?'boss':config.mode});this.audioClock=0;this.audio.enabled=config.sound;this.audio.start();this.keys=new Set();this.pressed=new Set();this.score=[0,0];this.stats=[0,1].map(()=>({actions:0,hits:0,damage:0,control:0,pickups:0,bestCombo:0}));this.round=1;this.replayBuffer=new ReplayBuffer();this.pause=false;this.t=0;this.clock=new FixedStepClock();this.frameAlpha=0;this.posePrevious=[];this.poseCurrent=[];this.shared=true;this.end=false;this.gamepads=[];this.particles=[];this.keyDown=e=>{if(this.pause||this.end||e.target?.matches?.('input,select,textarea,[contenteditable=true]'))return;if(e.code==='KeyV'&&!e.repeat){this.shared=!this.shared;this.callbacks.camera?.(this.shared)}if(CTRL.some(c=>Object.values(c).includes(e.code))){e.preventDefault();if(e.repeat&&!this.keys.has(e.code))return;this.keys.add(e.code);if(!e.repeat)this.pressed.add(e.code)}};this.keyUp=e=>this.keys.delete(e.code);this.blur=()=>{this.keys.clear();this.pressed.clear();this.config.clearInput?.()};window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);window.addEventListener('blur',this.blur);this.resetRound();this.loop=this.loop.bind(this);this.raf=requestAnimationFrame(this.loop)}
 initialHeat(index) {
  if (!this.config.campaignBoss || this.round !== 1) return 0;
  const heated = this.config.furnaceOutcome === 'pilot' ? 1 : this.config.furnaceOutcome === 'rival' ? 0 : -1;
  return index === heated ? 62 : 0;
 }
 resetRound(){this.core.state.projectiles=[];this.combatPressure=0;this.bots=[0,1].map(i=>{let base=(i===1&&this.config.campaignBoss)||MECHS[this.config.mechs[i]],m=i===0&&this.config.mode==='training'?tunedMech(base,this.config.modules):base;return {i,m,x:i?5.7:-5.7,z:0,y:0,vx:0,vz:0,vy:0,face:i?-Math.PI/2:Math.PI/2,wheel:0,flip:0,roll:0,flipTimer:0,recover:0,hp:m.hp,energy:100,heat:this.initialHeat(i),overheated:false,charge:0,spinAngle:0,active:0,actionHeld:false,hit:0,cd:0,knock:0,damageStage:0,fxClock:0,impactFlash:0,buffs:{shield:0,charge:0,nitro:0},combo:0,comboTime:0,collected:0,color:rgb(cosmeticColor(m,this.config.cosmetics?.[i])),team:i?[1,.27,.18]:[.12,.9,.95]}});this.posePrevious=this.bots.map(presentationPose);this.poseCurrent=this.posePrevious.map(pose=>({...pose}));this.roundBase=this.stats.map(x=>({...x}));this.particles=[];this.simTime=0;this.arenaSurge={phase:'idle',cycle:0,energyMultiplier:1};this.aiPolicy.reset();this.bossPhase=-1;this.trainingMoved=false;this.physics?.reset(this.bots);this.replayBuffer?.beginRound(this.round,this.stats.reduce((sum,s)=>sum+s.damage,0));
 // Symmetric pads; rotation between rounds gives both sides equivalent access.
 const pads=[[-4.4,-4.4],[4.4,4.4],[-4.4,4.4],[4.4,-4.4],[-2.6,0],[2.6,0]];
 this.pickups=pads.map(([x,z],i)=>({x,z,type:POWERUPS[(i+this.round-1)%POWERUPS.length],cooldown:0}));this.timer=this.config.mode==='training'?Infinity:90;this.phase='countdown';this.phaseTime=3;this.shake=0;this.pressed.clear();this.callbacks.reaction?.(null);this.callbacks.powerEvent?.(null);this.callbacks.skill?.(null);this.lastAnnouncement='3';this.callbacks.announce('3');this.audio.play('tick');this.callbacks.feed('Ronda '+this.round+' · Sistemas listos.');this.updateHUD()}
 setKey(key,on){if(on){if(this.pause||this.end)return;this.keys.add(key);this.pressed.add(key)}else{this.keys.delete(key);this.pressed.delete(key)}}
 setPaused(v){const wasPaused=this.pause;this.pause=v;this.keys.clear();this.pressed.clear();this.clock.reset();this.perfTime=0;this.perfFrames=0;this.drawLast=0;this.config.clearInput?.();this.audio.setPaused?.(v);if(v){cancelAnimationFrame(this.raf);this.raf=0}else if(!this.disposed){this.audio.start();if(wasPaused&&!this.raf)this.raf=requestAnimationFrame(this.loop)}}
 loop(ts){
  this.raf=0;
  if(this.disposed||this.pause)return;
  const frame=this.clock.advance(ts,step=>{
   this.posePrevious=this.poseCurrent;
   this.update(step);
   this.poseCurrent=this.bots.map(presentationPose);
  },()=>!this.pause);
  this.frameAlpha=frame.alpha;
  if(!this.pause){
   this.t+=frame.deltaSeconds;
   this.gamepads=typeof navigator!=='undefined'&&navigator.getGamepads?Array.from(navigator.getGamepads()):[];
   this.audioClock+=frame.deltaSeconds;
   if(this.audioClock>=.10){this.audioClock=0;const b=this.bots[0];if(b){const speed=this.phase==='active'?Math.hypot(b.vx,b.vz)/Math.max(1,b.m.speed):0;this.audio.setDrive?.(speed,this.phase==='active'&&b.actionHeld?b.charge:0);this.audio.setScene?.(this.end?'idle':this.phase,Math.max(speed,b.charge),this.combatPressure)}}
   if(!this.pause){const target=this.config.frameLimit||(this.r.kind==='CPU 3D'?30:60);if(!this.drawLast||ts-this.drawLast>=1000/target-1){this.drawLast=ts;this.render();this.perfFrames++;}}
   if(frame.elapsedSeconds>0){this.perfTime+=frame.elapsedSeconds;if(this.perfTime>=1.5){let fps=this.perfFrames/this.perfTime;if(this.config.quality==='auto')this.renderScale=adaptiveScale(this.renderScale,fps,this.r.kind==='CPU 3D',this.config.frameLimit||(this.r.kind==='CPU 3D'?30:60));this.callbacks.perf?.({fps:Math.round(fps),renderer:this.r.kind,scale:this.config.quality==='auto'?this.renderScale:this.config.quality==='low'?.65:1,renderMetrics:this.r.metrics?.()||null});this.perfTime=0;this.perfFrames=0}}
  }
  if(!this.disposed&&!this.pause)this.raf=requestAnimationFrame(this.loop)
 }
 controls(b,other){const playerInput=resolvePlayerControls({pilot:b,mode:this.config.mode,keys:this.keys,pressed:this.pressed,gamepads:this.gamepads,external:this.config.input?.(b.i)||{}});return playerInput||this.aiControls(b,other)}
 aiControls(b,other){
  const input=this.aiPolicy.decide(b,other,{simTime:this.simTime,pickups:this.pickups,canCollect:(pilot,type)=>this.canCollect(pilot,type)});
  if(b.m!==this.config.campaignBoss)return input;
  const tactic=pactTactics(b,other,input,this.simTime);
  if(tactic.phase!==this.bossPhase){this.bossPhase=tactic.phase;this.callbacks.bossPhase?.(tactic.phase,tactic.label);}
  return tactic.controls;
 }
 canCollect(b,type){return canCollectPower(b,type);}
 collectPower(b,p){const type=p.type;if(p.cooldown>0||!this.canCollect(b,type))return false;
  Object.assign(b,applyPowerUp(b,type));
  p.cooldown=type.respawn;b.collected++;this.stats[b.i].pickups=(this.stats[b.i].pickups||0)+1;
  this.burst(p.x,.65,p.z,rgb(type.color),18);this.audio.play(type.id,{pan:b.i===0?-.3:.3});this.callbacks.powerEvent?.({player:b.i,type});this.callbacks.feed(b.m.name+' · '+type.name+' / '+type.short);return true;
 }
 updatePowerups(dt){return this.presentPickupEvents(advanceReadyPowerups(this,dt,{training:this.config.mode==='training'}));}
 damageLevel(b){return damageLevel(b);}
 
 update(dt){
  const frame=this.core.advance(dt,{physics:this.physics,arena:this.arena,getControls:(bot,other)=>this.controls(bot,other)});
  if(frame.kind==='ended')return;
  if(frame.kind==='phase'){
   if(frame.announcement){this.lastAnnouncement=frame.announcement;this.callbacks.announce(frame.announcement);this.audio.play(frame.announcement==='¡COMBATE!'?'go':'tick')}
   if(frame.enteredActive)this.announceTime=.8;
   if(frame.phaseBefore==='between')this.updateParticles(dt);
   return;
  }
  if(frame.kind==='next-round'){this.round++;this.resetRound();this.updateParticles(dt);return;}
  if(frame.kind==='finish'){this.callbacks.finish(frame.result);return;}
  const events=frame.events;
  const closeness = Math.hypot(this.bots[0].x - this.bots[1].x, this.bots[0].z - this.bots[1].z);
  const pressing = closeness < 3.7 && this.bots.some(bot => bot.actionHeld) ? .25 : 0;
  this.combatPressure = Math.max(pressing, this.combatPressure - dt * .12);
  this.combatPressure = Math.min(1, this.combatPressure +
   events.impacts.reduce((pressure, contact) => pressure + (contact.impact.heavy ? .4 : .29), 0) +
   events.pilots.filter(pilot => pilot.actionStarted && closeness < 4.2).length * .12);
  if(frame.announcementCleared)this.callbacks.announce('');
  for(const pilot of events.pilots)this.presentPilotEvents(pilot);
  for(const launch of events.launches)this.audio.play(launch.kind==='cannon'?'cannon-launch':'missile-launch',{pan:launch.pilotIndex===0?-.3:.3});
  this.presentPickupEvents(events.pickups);this.presentCombatEvents(events.impacts);
  if(events.surgeChanged)this.callbacks.arenaEvent?.({phase:events.surgeChanged.phase,label:arenaSurgeLabel(events.surgeChanged.phase)});
  this.updateParticles(dt);this.replayBuffer?.observe(this);
  if(this.config.mode==='training')resetTrainingPilots(this,events.trainingKnockouts,this.physics);
  else if(events.winner!==null)this.finishRound(events.winner);
  this.hudClock=(this.hudClock||0)+dt;if(this.hudClock>=.075){this.hudClock=0;this.updateHUD()}
 }
 stepBot(b,other,dt){const events=stepPilotSimulation(b,other,this.controls(b,other),dt,{physics:this.physics,arena:this.arena});if(events.damageEffect){const effect=events.damageEffect;this.burst(effect.x,effect.y,effect.z,[1,.65,.21],effect.stage+1);if(effect.stage>=2)this.burst(effect.x,effect.y+.07,effect.z,[.31,.34,.38],1,'smoke')}if(events.recovered){this.audio.play('recover');this.callbacks.feed(b.m.name+' recuperando posición')}if(events.boostStarted)this.audio.play('turbo',{pan:b.i===0?-.3:.3});for(const hit of events.boundaryHits)this.burst(hit.x,.2,hit.z,[1,.59,.24],3);if(events.actionStarted){this.stats[b.i].actions++;this.audio.play(SOUND_CUES[b.m.id] ? b.m.id : 'action',{pan:b.i===0?-.3:.3})}this.stats[b.i].control+=events.controlTime}
 collide(){return this.presentCombatEvents(resolveActiveContacts(this,this.physics));}
 presentPilotEvents(events){const b=this.bots[events.pilotIndex];if(events.damageEffect){const effect=events.damageEffect;this.burst(effect.x,effect.y,effect.z,[1,.65,.21],effect.stage+1);if(effect.stage>=2)this.burst(effect.x,effect.y+.07,effect.z,[.31,.34,.38],1,'smoke')}if(events.recovered){this.audio.play('recover');this.callbacks.feed(b.m.name+' recuperando posición')}if(events.boostStarted)this.audio.play('turbo',{pan:b.i===0?-.3:.3});if(events.overheatedStarted){this.audio.play('overheat',{pan:b.i===0?-.3:.3});this.callbacks.thermalEvent?.({player:b.i,overheated:true});}if(events.overheatedEnded)this.callbacks.thermalEvent?.({player:b.i,overheated:false});for(const hit of events.boundaryHits)this.burst(hit.x,.2,hit.z,[1,.59,.24],3);if(events.actionStarted)this.audio.play(SOUND_CUES[b.m.id] ? b.m.id : 'action',{pan:b.i===0?-.3:.3})}
 presentPickupEvents(events){for(const event of events){const b=this.bots[event.pilotIndex],type=event.type;this.burst(event.x,.65,event.z,rgb(type.color),18);this.audio.play(type.id,{pan:b.i===0?-.3:.3});this.callbacks.powerEvent?.({player:b.i,type});this.callbacks.feed(b.m.name+' · '+type.name+' / '+type.short)}return events}
 presentCombatEvents(events){for(const event of events){const p=this.bots[event.attackerIndex],q=this.bots[event.targetIndex],{impact,oldStage,combo,skillTriggered,hitCount}=event,{damage}=impact,target=event.targetPosition,attacker=event.attackerPosition;if(impact.stageChanged){this.burst(target.x,.65+target.y,target.z,[.56,.61,.66],target.damageStage*3,'debris');this.callbacks.feed(q.m.name+' · blindaje dañado / nivel '+target.damageStage)}if(skillTriggered){this.callbacks.skill?.({player:p.i,count:combo});this.audio.play('combo')}const heavy=impact.heavy;this.shake=heavy?.48:.20;this.burst((attacker.x+target.x)/2,.48+Math.min(attacker.y,target.y),(attacker.z+target.z)/2,[1,.72,.24],heavy?42:21);if(heavy){this.burst(target.x,.48+target.y,target.z,[1,.35,.09],14);this.burst(target.x,.55+target.y,target.z,[.55,.59,.65],5,'debris');this.audio.play('heavy',{pan:q.i===0?-.3:.3});if(target.damageStage>=2&&target.damageStage>oldStage)this.audio.play('critical');const phrases=target.hp<=0?['¡SE ACABÓ EL MOTOR!','¡Nos quedamos sin blindaje!']:target.flipTimer>0?['¡EH, ESTOY BOCA ARRIBA!','¡Recupérate, máquina!']:['¡UY, ESO DOLIÓ!','¡Aguanta, máquina!','¡Eso sonó caro!','¡Que no se suelten los tornillos!'];this.callbacks.reaction?.({player:q.i,name:q.m.name,text:phrases[hitCount%phrases.length],damage,critical:target.damageStage>=2,ko:target.hp<=0})}else this.audio.play('hit',{pan:q.i===0?-.3:.3});this.callbacks.feed(p.m.name+' · impacto +'+damage+' pts');this.updateHUD()}return events}
 burst(x,y,z,color,count,kind='spark'){if(!this.config.effects)return;let cap=this.config.quality==='low'?65:this.r?.kind==='CPU 3D'?90:220;for(let j=0;j<count&&this.particles.length<cap;j++){let a=Math.random()*Math.PI*2,smoke=kind==='smoke',debris=kind==='debris',s=smoke?.18+Math.random()*.35:.8+Math.random()*(debris?3:6),life=smoke?1.2+Math.random()*.7:debris?.65+Math.random()*.65:.22+Math.random()*.46;this.particles.push({kind,x,y,z,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:smoke?.4+Math.random()*.4:1+Math.random()*5,life,max:life,color,size:smoke?.13:debris?.10+Math.random()*.14:.025+Math.random()*.045,rotation:a})}}
 updateParticles(dt){this.shake=Math.max(0,this.shake-dt);for(let j=this.particles.length-1;j>=0;j--){let p=this.particles[j];p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.rotation+=dt*7;if(p.kind==='smoke'){p.size+=dt*.24;p.vx*=.99;p.vz*=.99;}else{p.vy-=9*dt;if(p.y<.03){p.y=.03;p.vy=Math.abs(p.vy)*.28;p.vx*=.8;p.vz*=.8}}if(p.life<=0)this.particles.splice(j,1)}}
 finishRound(w){this.replayBuffer?.observe(this,true);this.arenaSurge={phase:'idle',cycle:this.arenaSurge?.cycle||0,energyMultiplier:1};this.callbacks.arenaEvent?.({phase:'idle',label:''});if(!this.core.completeRound(w))return;this.callbacks.announce(w<0?'EMPATE':(w===0?'P1':'P2')+' GANA LA RONDA');this.audio.play('win');this.updateHUD()}
 updateHUD(){this.callbacks.hud({bots:this.bots,score:this.score,round:this.round,timer:this.timer,phase:this.phase,pickups:this.pickups,trainingMoved:this.trainingMoved,music:this.audio.arrangement})}
 render(){let r=this.r,a=this.arena;const frame=createRenderFrame({bots:this.bots,previous:this.posePrevious,current:this.poseCurrent,alpha:this.frameAlpha,shared:this.shared,mode:this.config.mode,viewport:{width:this.canvas.clientWidth,height:this.canvas.clientHeight},motion:this.config.motion,time:this.t,shake:this.shake,arena:a,surge:this.arenaSurge,cameraOverride:this.cameraOverride,quality:this.config.quality,renderScale:this.renderScale});let drawBots=this.bots.map((bot,index)=>({...bot,...frame.poses[index]}));r.reset();if(!r.cacheStatic){for(let [shape,list] of Object.entries(this.staticScene.opaque))r.opaque[shape]=list.slice();r.transparent=this.staticScene.transparent.slice()}if(frame.surge){const surge=frame.surge;r.draw('ring',pose(0,.055,0,surge.outerRadius,.12,surge.outerRadius),surge.outerColor,surge.glow,surge.alpha);r.draw('ring',pose(0,.062,0,surge.innerRadius,.09,surge.innerRadius),surge.outerColor,.4,surge.innerAlpha)}for(const p of this.pickups){const c=rgb(p.type.color),ringColor=p.cooldown>0?c.map(v=>v*.33):c;r.draw('ring',pose(p.x,.065,p.z,1.92,.42,1.92),ringColor,-1);if(p.cooldown>0)continue;const y=.58+(this.config.motion?Math.sin(this.t*2.5+p.x)*.12:0),a=this.config.motion?this.t*.8:0;
 if(p.type.shape==='cross'){r.draw('cube',pose(p.x,y,p.z,.80,.23,.25,a),c,-1);r.draw('cube',pose(p.x,y,p.z,.25,.23,.80,a),c,-1);}
 else if(p.type.shape==='shield'){r.draw('armor',pose(p.x,y,p.z,.64,.18,.68,a),c,-1);r.draw('cube',pose(p.x,y+.10,p.z,.12,.09,.42,a),[.10,.28,.5],-1);}
 else if(p.type.shape==='pulse'){r.draw('cube',pose(p.x,y,p.z,.52,.52,.52,a,Math.PI/4,Math.PI/4),c,-1);}
 else if(p.type.shape==='crystal'){r.draw('armor',pose(p.x,y,p.z,.40,.86,.40,a,0,.25),c,-1);r.draw('ring',pose(p.x,y-.15,p.z,.85,.22,.85),c,-1);}
 else if(p.type.shape==='capacitor'){r.draw('cyl',pose(p.x,y,p.z,.49,.55,.49,a,0,Math.PI/2),c,-1);r.draw('cyl',pose(p.x,y+.18,p.z,.25,.08,.25),[.95,.8,.15],-1);}
 else{r.draw('cube',pose(p.x,y,p.z,.23,.20,.71,a+Math.PI/4),c,-1);r.draw('cube',pose(p.x+.12*Math.cos(a),y+.08,p.z-.12*Math.sin(a),.23,.20,.71,a-Math.PI/4),c,-1);}}
 for (const pulse of this.core.state.projectiles || []) {
  const angle = Math.atan2(pulse.vx, pulse.vz);
  const energy = pulse.kind === 'cannon' ? [1,.71,.26] : [.47,.81,1];
  r.draw('armor',pose(pulse.x,.69,pulse.z,.24,.23,pulse.kind==='cannon'?.52:.77,angle),energy,2.1);
  r.draw('cube',pose(pulse.x-Math.sin(angle)*.53,.69,pulse.z-Math.cos(angle)*.53,.11,.11,.9,angle),energy,1.8,.53);
 }for(let b of drawBots){robot(r,b,this.t);if(b.buffs.shield>0)r.draw('ring',pose(b.x,.8+b.y,b.z,2.85,.35,2.85),rgb(POWERUPS[1].color),-1,.65);r.draw('ring',pose(b.x,.045,b.z,2.65,.22,2.65),b.team,.65);}for(let p of this.particles){let life=p.life/p.max;if(p.kind==='smoke')r.box(p.x,p.y,p.z,p.size,p.size,p.size,p.color,0,0,.16*life,'sphere');else if(p.kind==='debris')r.draw('armor',pose(p.x,p.y,p.z,p.size*1.5,p.size*.45,p.size,p.rotation,p.rotation*.75),p.color,0,life<.3?life/.3:1);else{let a=Math.atan2(p.vx,p.vz),tilt=-Math.atan2(p.vy,Math.hypot(p.vx,p.vz));r.draw('cube',pose(p.x,p.y,p.z,p.size,p.size,p.size*5,a,tilt),p.color,1.7,Math.min(1,life*2));}}r.frame(frame.cameras,frame.fog,frame.accent,frame.quality)}
 destroy(){this.disposed=true;cancelAnimationFrame(this.raf);window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);window.removeEventListener('blur',this.blur);this.r.dispose();this.physics?.dispose();this.audio.dispose?.();this.keys.clear()}
}
