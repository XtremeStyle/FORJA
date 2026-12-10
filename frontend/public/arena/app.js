import { inviteToLogin, iconMarkup, notify } from '../assets/alerts.js';
import { audioSession } from '../assets/audio-session.js';
import {createReplayView} from './replay-view.js';
import {PACT_BOSS} from '../legacy/pact-boss.js';
import { ceremonyMarkup, mountCeremony } from './pact-ceremony.js';
import { furnaceMarkup, mountFurnace } from './furnace-panel.js';
import {StorySync} from './story-sync.js';
import {MECHS,ARENAS,MODES,POWERUPS,AI_LEVELS,CONTROL_GUIDE} from '../legacy/data.js';
import {Game} from '../legacy/engine.js';
import {heroPreview} from '../legacy/render3d.js';
import {readCosmetic,cosmeticColor,readTrainingModules,tunedMech} from '../workshop/catalog.js';
import {TouchInput,bindTouch,normalizeTouchSettings} from './input.js';
import {combatCondition} from './hud-state.js';
import {Narrator,Broadcast,revealScene,TUTORIAL,trainingStep,scoreText,LocalCup,CUP_STAGES,LocalCampaign,CAMPAIGN_STAGES} from './experience.js';
import {createEasterEggState,feedEasterEggKey,EASTER_EGG_MESSAGE} from './easter-egg.js';
const $=id=>document.getElementById(id), app=$('app'), touch=new TouchInput();
const narrator=new Narrator({onSpeaking:active=>game?.audio.setNarrating(active)});
const broadcast=new Broadcast({output:(line,options)=>{text($('broadcast-line'),line);narrator.speak(options.voiceLine,options);}});
const svg=(id)=>`<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 2 43 13v22L24 46 5 35V13Z" opacity=".5"/>${({repair:'<path d="M20 12h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="currentColor" stroke="none"/>',shield:'<path d="m24 12 12 5v9c0 7-7 11-12 14-5-3-12-7-12-14v-9z"/><path d="m18 25 4 4 8-9"/>',pulse:'<path d="M10 25h9l4-12 6 22 4-10h5"/>',crystal:'<path d="M24 8 34 24 24 40 14 24Z M14 24h20"/>',capacitor:'<path d="M15 14v20h18V14z M20 10v4m8-4v4m-8 20v4m8-4v4 M20 24h8"/>',bolt:'<path d="m27 10-15 17h11l-2 11 15-17H25z" fill="currentColor" stroke="none"/>'})[id]||''}</svg>`;
const ARENA_IDS=['foundry','neon','hangar'];let easterEggState=createEasterEggState();let favorite=null,account=false,favoriteBusy=false;
const defaults={quality:'auto',sound:true,voice:false,captions:true,humor:true,ambience:true,music:true,volume:.65,effects:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,frameLimit:0,touch:normalizeTouchSettings()};let settings={...defaults};try{const saved=JSON.parse(localStorage.getItem('forja.arena02.settings')||'{}');for(const k of ['sound','voice','captions','humor','ambience','music','effects','motion'])if(typeof saved[k]==='boolean')settings[k]=saved[k];if(['auto','low','high'].includes(saved.quality))settings.quality=saved.quality;if([0,30,60].includes(saved.frameLimit))settings.frameLimit=saved.frameLimit;if(Number.isFinite(saved.volume)&&saved.volume>=0&&saved.volume<=1)settings.volume=saved.volume;settings.touch=normalizeTouchSettings(saved.touch)}catch{}
let matchGeneration=0;
let starting=false,mode='solo',chosen=[0,1],pilot=0,preview=null,game=null,modalKind='',modalFocus=null,controls=null,showTouch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0,training=0,reactionTimer=0,finishResult=null,expanded=false,leaving=false;
let replayViewer=null,replayParent='';
let furnaceOutcome;
const GHOST_ECHO = { ...MECHS[3], id: 'eco', name: 'ECO DE MANTENIMIENTO', role: 'Prototipo', color: '#83818f' };
let ghostPractice = false;
let foundSeal = false;
let furnaceCleanup;
const pactAudioOwner = Symbol('pact');
const hangarAudioOwner = Symbol('hangar');
let hangarMusic = false;
const clearedCourses = new Set();
const chassisRequirements = [null, null, null, null, 'first', 'route', 'precision', 'cycles', 'sensor', 'relay'];
const courseNames = { first: 'Primer circuito', route: 'Ruta de servicio', precision: 'Precisión',
 cycles: 'Ciclos orbitales', sensor: 'Sensor frontal', relay: 'Relevo de balizas' };
const chassisAvailable = index => story.fullReview || !chassisRequirements[index] || clearedCourses.has(chassisRequirements[index]);
const hasPactSeal = () => foundSeal || story.fullReview;

function updateHangarMusic() {
 const wanted = !document.hidden && !$('hangar').hidden && !modalKind && settings.music && settings.sound && settings.volume > 0;
 if (wanted === hangarMusic) return;
 hangarMusic = wanted;
 if (!wanted) { audioSession.stopScene(hangarAudioOwner); return; }
 audioSession.level(settings.volume);
 audioSession.musicVolume(.5);
 void audioSession.scene(hangarAudioOwner, 'hangar');
}

async function syncGarage() {
 storyReady ??= story.load();
 await storyReady;
 if (story.pilot && !story.fullReview) {
  try {
   const response = await fetch('/api/academy', { signal: AbortSignal.timeout(4000) });
   if (response.ok) for (const course of (await response.json()).completed) clearedCourses.add(course);
  } catch { /* Starter chassis remain available. */ }
 }
 if (story.fullReview) {
  unlockGhost(false);
  $('ghost-practice').hidden = false;
  text($('service-status'), 'Perfil de revisión completo. Eco y sello IX disponibles.');
 }
 if (!starting && !game) renderSelection(false);
}
function playPactCue(id, volume = .7) {
 if (settings.sound && settings.volume > 0) audioSession.effect(id, { volume });
}
try { foundSeal = sessionStorage.getItem('forja.seal.ix') === '1'; } catch {}
let cup=null;
const story=new StorySync();
let storyReady;
let modeRequest = 0;

function updateStoryStatus(){
 const message={
  loading:'Consultando progreso…',
  guest:'El progreso invitado se guarda en este navegador.',
  connected:'Progreso sincronizado con tu cuenta.',
  pending:'Progreso pendiente de sincronizar. Se reintentará al volver a abrir la campaña.',
  unavailable:'Guardado no disponible. Puedes seguir jugando en esta sesión.'
 }[story.state];
 document.querySelectorAll('[data-story-status]').forEach(node=>text(node,message));
 $('story-status').hidden=cup?.kind!=='campaign';
}

async function selectCampaign(){
 ghostPractice = false;
 furnaceOutcome=undefined;
 const pending=new LocalCampaign();
 cup=pending;
 mode='solo';
 pilot=0;
 renderSelection();
 storyReady??=story.load();
 await storyReady;
 if(cup!==pending)return;
 if (!story.pilot) {
  cup = null;
  renderSelection(false);
  void inviteToLogin();
  return;
 }
 cup=new LocalCampaign(story.fullReview ? CAMPAIGN_STAGES.length - 1 : story.completed);
 renderSelection(false);
 void saveStory();
}

async function saveStory(){
 updateStoryStatus();
 await story.save();
 updateStoryStatus();
}
window.addEventListener('online',saveStory);

function offerPact() {
 closeModal(false);
 hangarMusic = false;
 audioSession.stopScene(hangarAudioOwner);
 if (hasPactSeal() && settings.sound && settings.volume > 0) {
  audioSession.level(settings.volume);
  void audioSession.unlock().then(ready => { if (ready && modalKind === 'pact') playPactCue('contract-whisper'); });
  if (settings.music) void audioSession.playContract(pactAudioOwner);
 }
 openModal('pact', hasPactSeal() ? 'Contrato IX' : 'Citaciones de la final', hasPactSeal() ? `
  <div class="pact-cover pact-paper" tabindex="0">
   <div class="pact-emblem" aria-hidden="true">Ⅸ</div>
   <p class="pact-inventory">FUNDICIÓN IX / ARCHIVO SELLADO</p>
   <h3 id="contract-title">Contrato de reencarnación</h3>
   <p class="pact-lead">Tras cruzar la meta recuperaste la caja negra del F-09. La conectaste a tu cabina para averiguar quién había desaparecido de la parrilla. La voz salió por tu radio con tu propio indicativo.</p>
   <blockquote>«Me llaman Lucifer. Tú le devolviste corriente a mi jaula. Ahora la Fundición ha inscrito tu indicativo junto al mío».</blockquote>
   <ol class="pact-terms">
    <li><b>Firma y sello.</b> Elige si aceptas disputar el registro del F-09.</li>
    <li><b>Mesa de relés.</b> Los sellos calientes castigan el motor de quien los recibe. Pierde el banco que acumule más calor.</li>
    <li><b>Arena.</b> El resultado de la mesa determina el calor inicial. La pelea decide quién sale de la Fundición.</li>
   </ol>
   <p class="pact-signature">Lucifer <span>Sello de la Fundición</span></p>
  </div>
  <div class="pact-actions">
   <button class="primary" data-command="pact-sign">Firmar y sellar el contrato ${iconMarkup('arrow-up-right')}</button>
   <button class="ghost" data-command="pact-decline">Elegir el cierre oficial</button>
  </div>
 ` : `
  <div class="pact-cover pact-paper" tabindex="0">
   <div class="pact-emblem muted" aria-hidden="true">Ⅸ</div>
   <p class="pact-inventory">FUNDICIÓN IX / CITACIÓN ABIERTA</p>
   <h3>Atlas te espera en el cierre oficial.</h3>
   <p class="pact-lead">La citación sellada con Lucifer sigue archivada. Se abre con el sello de la Fundición.</p>
   <p class="pact-hint">Pista: en el hangar de la Arena, despliega «Terminal de mantenimiento» y sigue la nota del turno.</p>
  </div>
  <button class="primary" data-command="pact-decline">Disputar el cierre oficial</button>
 `);
}

function commitPact(signed, outcome) {
 if (!cup?.choosePact(signed)) return;
 furnaceOutcome = outcome;
 audioSession.stopScene(pactAudioOwner);
 closeModal(false);
 void start();
}

function openFurnace() {
 if (!hasPactSeal() || !cup?.needsPact) return;
 playPactCue('contract-stamp');
 closeModal(false);
 openModal('furnace', 'Firma y sello', ceremonyMarkup);
 furnaceCleanup = mountCeremony(document.querySelector('[data-ceremony]'), openRelayTrial, playPactCue);
}

function openRelayTrial() {
 closeModal(false);
 openModal('furnace', 'Mesa de relés', furnaceMarkup);
 furnaceCleanup = mountFurnace(document.querySelector('[data-trial]'), outcome => commitPact(true, outcome), playPactCue);
}

async function selectMode(selection) {
 if (!['training', 'solo', 'local', 'cup', 'campaign'].includes(selection)) return;
 const request = ++modeRequest;
 ghostPractice = false;
 if (selection === 'cup') {
  storyReady ??= story.load();
  await storyReady;
  if (request !== modeRequest || starting || game) return;
  if (!story.pilot) { void inviteToLogin(); return; }
 }
 if (selection === 'campaign') {
  void selectCampaign();
  return;
 }
 cup = selection === 'cup' ? new LocalCup() : null;
 const refreshPreview = pilot !== 0 || Boolean(importedModules && ((mode === 'training') !== (selection === 'training')));
 mode = cup ? 'solo' : selection;
 pilot = 0;
 renderSelection(refreshPreview);
}

function configureCup(){if(!cup)return;mode='solo';pilot=0;$('difficulty').value=cup.stage.difficulty;$('arena-select').value=String(cup.stage.arena);chosen[1]=cup.kind!=='campaign'&&chosen[0]===cup.stage.opponent?(cup.stage.opponent+1)%MECHS.length:cup.stage.opponent;}
function cupPlan(){const el=$('cup-plan');el.hidden=!cup;updateStoryStatus();if(!cup)return;const campaign=cup.kind==='campaign',stages=campaign?CAMPAIGN_STAGES:CUP_STAGES;el.textContent=campaign?`${cup.wins}/${CAMPAIGN_STAGES.length} capítulos · ${cup.stage.name} — ${cup.stage.briefing}`:stages.map((s,i)=>`${i<cup.wins?'✓':i+1}. ${s.name} · ${AI_LEVELS[s.difficulty].name}`).join(' / ')+' · Si pierdes, reinicia. Si empatas, repite.';}
const importedDesign=readCosmetic(location.search), importedModules=importedDesign?readTrainingModules(location.search):null;if(importedModules&&!cup)mode='training';let paint=importedDesign?.paint||'factory';if(importedDesign)chosen[0]=MECHS.findIndex(m=>m.id===importedDesign.chassis);
const text=(el,value)=>{if(el.textContent!==String(value))el.textContent=value};
const telemetryQuery=matchMedia('(max-width: 600px)');let telemetryChosen=false;
function setTelemetry(expanded){const hud=$('battle-hud-details'),value=expanded?'expanded':'collapsed';if(hud.dataset.telemetry!==value)hud.dataset.telemetry=value;const button=$('telemetry');if(button.getAttribute('aria-expanded')!==String(expanded))button.setAttribute('aria-expanded',String(expanded));text(button.querySelector('span'),expanded?'Datos −':'Datos +')}
setTelemetry(!telemetryQuery.matches);
telemetryQuery.addEventListener?.('change',event=>{if(!telemetryChosen)setTelemetry(!event.matches)});
function toggleTelemetry(){telemetryChosen=true;setTelemetry($('battle-hud-details').dataset.telemetry!=='expanded')}
const formatTime=v=>{if(!Number.isFinite(v))return '∞';const sec=Math.max(0,Math.ceil(v));return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`};
const ARENA_MODES = [
 { ...MODES.find(item => item.id === 'training'), mark: '○' },
 { id: 'campaign', name: 'Campaña', desc: 'Seis capítulos en la Fundición', mark: '▥' },
 { ...MODES.find(item => item.id === 'solo'), mark: '◇' },
 { ...MODES.find(item => item.id === 'local'), mark: '◫' },
 { id: 'cup', name: 'Copa local', desc: 'Tres duelos de dificultad creciente', mark: '△' },
];

function buildSelection() {
 $('robots').innerHTML = MECHS.map((robot, index) => `
  <button class="robot-card" type="button" data-robot="${index}" style="--c:${robot.color}">
   <img src="/assets/${robot.id}.svg" alt=""><span><strong>${robot.name}</strong><small>${robot.role}</small></span>
   <span class="mark" aria-hidden="true">◇</span>
  </button>`).join('');
 $('modes').innerHTML = ARENA_MODES.map(item => `
  <button class="mode-card" type="button" data-mode="${item.id}">
   <span class="symbol" aria-hidden="true">${item.mark}</span><span><b>${item.name}</b><small>${item.desc}</small></span>
  </button>`).join('');
}

function updateFavoriteControls() {
 const locked = !!cup || !account || favoriteBusy;
 $('favorite-save').disabled = locked;
 $('favorite-load').disabled = locked || !favorite;
}

function refreshChassisPreview(chassis) {
 preview?.dispose();
 preview = null;
 const old = $('preview');
 const canvas = old.cloneNode(false);
 old.replaceWith(canvas);
 $('preview-fallback').src = `/assets/${chassis.id}.svg`;
 canvas.hidden = false;
 try { preview = heroPreview(canvas, chassis); } catch { /* Use the chassis illustration. */ }
 canvas.hidden = !preview;
 $('preview-fallback').hidden = !!preview;
}

function renderSelection(refreshPreview = true) {
 configureCup();
 cupPlan();

 const activeMode = cup ? (cup.kind === 'campaign' ? 'campaign' : 'cup') : mode;
 const base = MECHS[chosen[pilot]];
 const tuned = pilot === 0 && mode === 'training' && importedModules ? tunedMech(base, importedModules) : base;
 const chassis = { ...tuned, color: cosmeticColor(base, pilot === 0 ? paint : 'factory') };
 const start = $('start');
 start.disabled = activeMode === 'campaign' && story.state === 'loading';
 text(start.firstElementChild, {
  campaign: 'Iniciar campaña', cup: 'Iniciar copa', training: 'Iniciar entrenamiento',
  local: 'Iniciar duelo local', solo: 'Iniciar duelo',
 }[activeMode]);
 $('hangar').dataset.mode = activeMode;
 $('lab-note').hidden = !(importedModules && mode === 'training');
 $('pilot-switch').hidden = mode !== 'local';
 for (const button of $('pilot-switch').querySelectorAll('button')) {
  button.setAttribute('aria-pressed', String(Number(button.dataset.pilot) === pilot));
 }
 for (const button of $('robots').querySelectorAll('button')) {
  const index = Number(button.dataset.robot);
  const selected = index === chosen[pilot];
  const locked = !chassisAvailable(index);
  button.classList.toggle('chassis-locked', locked);
  if (locked) button.setAttribute('aria-description', 'Completa ' + courseNames[chassisRequirements[index]] + ' en Academia');
  else button.removeAttribute('aria-description');
  button.setAttribute('aria-pressed', String(selected));
  text(button.querySelector('.mark'), locked ? '🔒' : selected ? '◆' : '◇');
 }
 for (const button of $('modes').querySelectorAll('button')) {
  button.setAttribute('aria-pressed', String(button.dataset.mode === activeMode));
 }
 $('difficulty').disabled = !!cup || mode !== 'solo';
 $('arena-select').disabled = !!cup;
 updateFavoriteControls();
 text($('difficulty-note'), mode === 'solo' ? AI_LEVELS[$('difficulty').value].description : '');
 text($('arena-note'), ARENAS[Number($('arena-select').value) || 0].desc);
 document.querySelector('.showcase').style.setProperty('--robot', chassis.color);
 text($('robot-code'), chassis.role.toUpperCase());
 text($('robot-name'), chassis.name);
 text($('robot-desc'), chassis.desc);
 text($('ability'), chassis.ability.toUpperCase());
 $('stats').innerHTML = [['Blindaje', chassis.hp, 150], ['Velocidad', chassis.speed, 6.6], ['Impacto', chassis.damage, 20]]
  .map(([name, value, max]) => `<div><div class="stat-name"><span>${name}</span><b>${value}</b></div><div class="meter"><i style="width:${Math.min(100, value / max * 100)}%"></i></div></div>`).join('');
 if (refreshPreview) refreshChassisPreview(chassis);
 updateHangarMusic();
}
buildSelection();
text($('chassis-count'),`${MECHS.length} CHASIS`);
$('arena-select').innerHTML=ARENAS.map((a,i)=>`<option value="${i}">${a.name}</option>`).join('');$('module-cards').innerHTML=POWERUPS.map(p=>`<article class="module" style="--c:${p.color}">${svg(p.icon)}<div><b>${p.name}</b><small>${p.short}</small></div></article>`).join('');$('powerbar').innerHTML=POWERUPS.map(p=>`<div class="power-chip" style="--c:${p.color}" data-module="${p.id}">${svg(p.icon)}<div><b>${p.name}</b><small>Disponible</small></div></div>`).join('');$('radar-pads').innerHTML=POWERUPS.map((p,i)=>`<rect data-radar="${i}" x="0" y="0" width="10" height="10" rx="2" fill="${p.color}"/>`).join('');
function validFavorite(value){return value&&MECHS.some(m=>m.id===value.chassis)&&ARENA_IDS.includes(value.arena)&&Object.hasOwn(AI_LEVELS,value.difficulty)}
function favoriteUI(message){text($('favorite-state'),message);updateFavoriteControls()}
async function favoriteRequest(method='GET',body){const options={method,credentials:'same-origin',signal:AbortSignal.timeout(10000),headers:{'Accept':'application/json'}};if(method==='POST'){options.headers['Content-Type']='application/json';options.headers['X-Forja-Client']='1';options.body=JSON.stringify(body)}const r=await fetch('/api/pilot/loadout',options);if(r.status===401){account=false;favorite=null;favoriteUI('Inicia sesión en el centro');return null}if(!r.ok)throw Error('No se pudo guardar o consultar');const value=await r.json();if(!validFavorite(value))throw Error('Respuesta no válida');account=true;return value}
async function refreshFavorite(){try{favorite=await favoriteRequest();if(favorite)favoriteUI('Perfil conectado')}catch{favoriteUI('Servidor no disponible')}}
async function storeFavorite(){if(cup||!account||favoriteBusy)return;favoriteBusy=true;favoriteUI('Guardando…');try{const value=await favoriteRequest('POST',{chassis:MECHS[chosen[0]].id,arena:ARENA_IDS[Number($('arena-select').value)],difficulty:$('difficulty').value});if(value){favorite=value;favoriteUI('Guardado en SQL')}}catch{favoriteUI('No se pudo guardar')}finally{favoriteBusy=false;updateFavoriteControls()}}
function restoreFavorite(){if(cup||!favorite||!account)return;chosen[0]=MECHS.findIndex(m=>m.id===favorite.chassis);pilot=0;$('arena-select').value=String(ARENA_IDS.indexOf(favorite.arena));$('difficulty').value=favorite.difficulty;renderSelection();favoriteUI('Configuración cargada')}
$('favorite-save').onclick=storeFavorite;$('favorite-load').onclick=restoreFavorite;
function saveSettings(){try{localStorage.setItem('forja.arena02.settings',JSON.stringify(settings))}catch{}narrator.enabled=settings.voice&&settings.sound&&settings.volume>0;narrator.volume=settings.volume;broadcast.humor=settings.humor;$('broadcast').hidden=!settings.captions;if(!narrator.enabled)narrator.stop();document.documentElement.classList.toggle('reduce-motion',!settings.motion);if(game){Object.assign(game.config,settings);game.audio.enabled=settings.sound;game.audio.volume=settings.volume;game.audio.ambience=settings.ambience;game.audio.music=settings.music;narrator.volume=settings.volume;if(settings.sound)game.audio.start();}updateHangarMusic();}
function setCamera(shared){if(game)game.shared=shared;$('split').hidden=mode!=='local'||shared;$('camera').setAttribute('aria-pressed',String(!shared));$('camera').title=shared?'Cambiar a cámara personal':'Cambiar a vista compartida';}
function renderTouch(){controls?.destroy();touch.configure(settings.touch);$('touch-deck').dataset.layout=settings.touch.layout;$('touch-deck').style.setProperty('--touch-scale',settings.touch.size);$('touch-deck').style.setProperty('--touch-opacity',settings.touch.opacity);$('touch-deck').innerHTML=Array.from({length:mode==='local'?2:1},(_,p)=>`<div class="touch-player" data-player="${p}"><div class="stick-wrap"><span class="touch-label">P${p+1} / CONDUCCIÓN</span><div class="stick" data-player="${p}" data-touch="stick" aria-label="Joystick de conducción P${p+1}"><span class="nub">✛</span></div></div><div class="touch-buttons"><button class="touch-button" data-player="${p}" data-touch="action" aria-label="Mantener mecanismo">◈ MECANISMO<br><small>MANTENER</small></button><button class="touch-button" data-player="${p}" data-touch="boost" aria-label="Activar turbo">ϟ TURBO</button><button class="touch-button" data-player="${p}" data-touch="recover" aria-label="Enderezar robot">↻ ENDEREZAR</button></div></div>`).join('');controls=bindTouch($('touch-deck'),touch,()=>!!game&&!game.pause&&!game.end&&!modalKind,()=>settings.touch);toggleTouch(showTouch);$('keyline').innerHTML=(mode==='local'?[['W A S D / ↑ ↓ ← →','Conducir'],['F / J','Mecanismo'],['Q / L','Turbo'],['R / K','Enderezar'],['V','Cámara'],['ESC','Pausa']]:[['W A S D','Conducir'],['F','Mantener mecanismo'],['Q','Turbo'],['R','Enderezar'],['V','Cámara'],['ESC','Pausa']]).map(([k,l])=>`<span><b>${k}</b> ${l}</span>`).join('')}
function toggleTouch(value){showTouch=value;controls?.reset();$('touch-deck').hidden=!value;$('touch-toggle').setAttribute('aria-pressed',String(value));text($('touch-toggle'),value?'Ocultar mandos':'Mandos táctiles')}
function renderCoach(){if(training===4)$('coach').hidden=true;const t=TUTORIAL[training];text($('coach-count'),String(Math.min(training+1,4)).padStart(2,'0'));text($('coach-title'),t.title);text($('coach-detail'),t.detail);$('coach-progress').innerHTML=Array.from({length:4},(_,i)=>`<i class="${i<training?'done':''}"></i>`).join('')}
function updateHUD(d){const section = $('score-section');
 text(section, d.music && settings.music && settings.sound ? 'Banda sonora · ' + d.music : 'Módulos y controles');
 section.dataset.intensity = d.music || '';
 d.bots.forEach((b,i)=>{const h=$(i?'p2-hud':'p1-hud');text(h.querySelector('[data-name]'),b.m.name);text(h.querySelector('[data-life]'),Math.ceil(b.hp));const condition=combatCondition(b),conditionNode=h.querySelector('[data-condition]');text(conditionNode,condition.label);if(conditionNode.hidden===Boolean(condition.label))conditionNode.hidden=!condition.label;if(conditionNode.dataset.state!==condition.state)conditionNode.dataset.state=condition.state;for(const [name,value] of [['hp',b.hp/b.m.hp*100],['energy',b.energy],['charge',b.charge*100],['heat',b.heat||0]]){const e=h.querySelector(`[data-${name}]`),w=`${Math.max(0,Math.min(100,value)).toFixed(1)}%`;if(e.style.width!==w)e.style.width=w}const heat=Math.round(b.heat||0),heatMeter=h.querySelector('.thermal');heatMeter.setAttribute('aria-valuenow',heat);h.dataset.thermal=b.overheated?'locked':heat>=65?'warning':'ready';text(h.querySelector('[data-heat-text]'),heat+'%');text(h.querySelector('[data-thermal-status]'),b.overheated?'TURBO BLOQUEADO · ENFRIANDO':heat>=65?'CALOR ALTO':'');text(h.querySelector('[data-energy-text]'),Math.round(b.energy));text(h.querySelector('[data-charge-text]'),Math.round(b.charge*100)+'%');const buff=POWERUPS.filter(p=>p.duration&&b.buffs[p.id]>0).map(p=>`${p.name} ${Math.ceil(b.buffs[p.id])}s`).join(' · ');text(h.querySelector('[data-buffs]'),buff||'Sin potenciación activa');const dot=$(i?'radar-b':'radar-a');dot.setAttribute('cx',110+b.x*10);dot.setAttribute('cy',89+b.z*10)});text($('round'),`RONDA ${String(d.round).padStart(2,'0')}`);text($('clock'),formatTime(d.timer));text($('score-a'),d.score[0]);text($('score-b'),d.score[1]);d.pickups.forEach((p,i)=>{const chip=$('powerbar').querySelector(`[data-module="${p.type.id}"]`);text(chip.querySelector('small'),p.cooldown>0?`${Math.ceil(p.cooldown)} s`:'Disponible');const dot=$('radar-pads').children[i];dot.setAttribute('x',105+p.x*10);dot.setAttribute('y',84+p.z*10);dot.setAttribute('fill',p.type.color);dot.setAttribute('opacity',p.cooldown>0?.3:1)});if(mode==='training'&&game){const next=trainingStep(training,d.bots[0],game.stats[0],d.trainingMoved);if(next!==training){training=next;renderCoach();if(next===4)broadcast.emit('training')}}}
function announce(s){text($('announcement'),s);const intro=$('cinema');const countdown=['3','2','1'].includes(s);intro.hidden=!countdown;intro.classList.toggle('active',countdown);if(countdown){const a=MECHS[chosen[0]],b=cup?.pact?PACT_BOSS:ghostPractice?GHOST_ECHO:MECHS[chosen[1]];text($('cinema-a'),a.name);text($('cinema-b'),b.name);text($('cinema-mode'),cup?`${cup.kind==='campaign'?'CAPÍTULO':'COPA'} · ${cup.stage.name.toUpperCase()}`:mode==='training'?'SESIÓN DE ENTRENAMIENTO':mode==='local'?'DUELO LOCAL':'DUELO CONTRA IA');intro.style.setProperty('--team-a',cosmeticColor(a,paint));intro.style.setProperty('--team-b',b.color);text($('cinema-round'),game?`RONDA ${String(game.round).padStart(2,'0')}`:'RONDA 01');}if(s==='3')broadcast.emit('round',{names:chosen.map(i=>MECHS[i].name),round:game?.round||1});else if(s==='¡COMBATE!')broadcast.emit('go',{training:mode==='training'});else if(s.includes('GANA')||s==='EMPATE')broadcast.emit('roundEnd',{label:s==='EMPATE'?'La ronda termina en empate.':s.replace('P1','Piloto uno').replace('P2',mode==='local'?'Piloto dos':'La inteligencia artificial')});}
function react(event){clearTimeout(reactionTimer);$('reaction').hidden=true;if(!event)return;text($('react-name'),event.name+' / IMPACTO');text($('react-text'),event.text);text($('react-damage'),`−${event.damage} HP`);$('reaction').hidden=false;reactionTimer=setTimeout(()=>$('reaction').hidden=true,2200);broadcast.emit('impact',event)}
function stop(){replayViewer?.dispose();replayViewer=null;replayParent='';game?.destroy();game=null;controls?.destroy();controls=null;touch.clear();narrator.reset();broadcast.reset();text($('broadcast-line'),'Sistemas listos.');clearTimeout(reactionTimer);$('reaction').hidden=true;}
function returnHangar(){ghostPractice=false;if(cup)cup=cup.kind==='campaign'?new LocalCampaign(story.fullReview ? CAMPAIGN_STAGES.length - 1 : story.completed):new LocalCup();stop();closeModal(false);leaveFull();$('battle').hidden=true;$('hangar').hidden=false;renderSelection();revealScene($('hangar'),settings.motion);window.scrollTo(0,0)}
async function start(){
 if(starting || (cup?.kind==='campaign' && story.state==='loading'))return;
 if (!chassisAvailable(chosen[0]) || (mode === 'local' && !chassisAvailable(chosen[1]))) {
  void notify('Elige un chasis disponible o completa su circuito en Academia.');
  return;
 }
 if(cup && !story.pilot){void inviteToLogin();return;}
 if(cup?.kind==='campaign' && cup.needsPact){offerPact();return;}
 const generation=matchGeneration;
 if(settings.sound && settings.volume>0){audioSession.level(settings.volume);void audioSession.unlock();}
 starting=true;if(cup){configureCup();if(!cup.begin()){starting=false;return;}}stop();closeModal(false);preview?.dispose();preview=null;$('hangar').hidden=true;updateHangarMusic();$('battle').hidden=false;revealScene($('battle'),settings.motion);window.scrollTo(0,0);training=0;finishResult=null;$('coach').hidden=mode!=='training';renderCoach();renderTouch();text($('arena-title'),`ARENA / ${ARENAS[Number($('arena-select').value)].name.toUpperCase()}`);text($('match-mode'),cup?`${cup.kind==='campaign'?'CAPÍTULO':'COPA'} ${cup.index+1}/${cup.kind==='campaign'?CAMPAIGN_STAGES.length:CUP_STAGES.length} · ${AI_LEVELS[cup.stage.difficulty].name.toUpperCase()}`:mode==='training'?'PRÁCTICA':mode==='local'?'DUELO LOCAL':AI_LEVELS[$('difficulty').value].name.toUpperCase());text($('p2-code'),mode==='local'?'P2':mode==='training'?'BOT':'IA');text($('round-caption'),mode==='training'?'SIN LÍMITE':'MEJOR DE 3');$('arena-surge').hidden=true;text($('arena-surge'),'');setCamera(true);text($('perf'),'CALIBRANDO');const old=$('game'),canvas=old.cloneNode(false);old.replaceWith(canvas);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(game&&!modalKind)showPause('Se perdió el contexto gráfico. Vuelve al hangar y reinicia la partida.')});const rendererSelection=new URLSearchParams(location.search).get('renderer'),physicsSelection=new URLSearchParams(location.search).get('physics');let physicsAdapter;
 try{physicsAdapter=physicsSelection==='rapier'?await (await import('../../src/app/arena/rapier-adapter.js')).createRapierAdapter(ARENAS[Number($('arena-select').value)]):null;const rendererClass=rendererSelection==='three'?(await import('../legacy/three-renderer.js')).ThreeRenderer:null;
 if(generation!==matchGeneration){physicsAdapter?.dispose();return;}
 game=new Game(canvas,{renderer:rendererSelection==='three'?'three':'legacy',rendererClass,mode,mechs:[...chosen],campaignBoss:cup?.pact?PACT_BOSS:ghostPractice?GHOST_ECHO:null,furnaceOutcome:cup?.pact?furnaceOutcome:undefined,cosmetics:[paint,'factory'],modules:mode==='training'?importedModules:null,arena:Number($('arena-select').value),physicsAdapter,difficulty:$('difficulty').value,...settings,input:p=>touch.get(p),clearInput:()=>controls?.reset()},{hud:updateHUD,announce,feed:s=>text($('feed'),s),camera:setCamera,perf:({fps,renderer,scale,renderMetrics})=>{text($('perf'),`${renderer} · ${fps} FPS · ${Math.round(scale*100)}%`);if(renderMetrics){$('perf').dataset.drawCalls=renderMetrics.drawCalls;$('perf').dataset.triangles=renderMetrics.triangles}},reaction:react,powerEvent:e=>{if(e){text($('feed'),`P${e.player+1} · ${e.type.name} / ${e.type.short}`);broadcast.emit('pickup',{player:e.player,id:e.type.id})}},skill:e=>{if(e){text($('feed'),`P${e.player+1} · RACHA ×${e.count}`);broadcast.emit('streak',e)}},thermalEvent:e=>{if(e?.overheated)broadcast.emit('overheat',e)},arenaEvent:e=>{if(!e)return;const node=$('arena-surge');text(node,e.label);node.hidden=!e.label;node.dataset.phase=e.phase;if(e.phase==='warning')broadcast.emit('arenaWarning')},bossPhase:(phase,label)=>text($('match-mode'),`SOMBRA · ${phase+1}/4 · ${label}`),finish:finish});if(cup?.kind==='campaign')text($('feed'),cup.stage.briefing);canvas.focus({preventScroll:true})}catch(e){if(generation!==matchGeneration||!game)physicsAdapter?.dispose();if(generation!==matchGeneration)return;returnHangar();openModal('error','No se pudo iniciar',`<p>El dispositivo no pudo crear un contexto gráfico. Prueba otro navegador o ajusta la calidad.</p>`);console.error(e)}finally{if(generation===matchGeneration)starting=false}}
function openModal(kind,title,html){if(modalKind)return;modalKind=kind;$('modal').dataset.kind=kind;modalFocus=document.activeElement;game?.setPaused(true);controls?.reset();narrator.stop();text($('modal-title'),title);$('modal-content').innerHTML=html;$('modal').hidden=false;$('main').inert=true;document.querySelector('.top').inert=true;document.querySelector('footer').inert=true;$('close').hidden=kind==='result';($('modal-content').querySelector('button,input,select')||$('close')).focus({preventScroll:true})}
function closeModal(resume=true){if(!modalKind)return;if(modalKind==='furnace'){furnaceCleanup?.();furnaceCleanup=undefined;}if(modalKind==='highlight'&&resume){return closeHighlight()}const kind=modalKind;if((kind==='pact'||kind==='furnace')&&resume)audioSession.stopScene(pactAudioOwner);modalKind='';delete $('modal').dataset.kind;$('modal').hidden=true;$('main').inert=false;document.querySelector('.top').inert=false;document.querySelector('footer').inert=false;if(resume&&kind!=='result'){game?.setPaused(false);modalFocus?.focus?.({preventScroll:true});updateHangarMusic();}}
function highlightButton(){return game?.replayBuffer?.clip()?'<button class="ghost highlight-btn" data-command="highlight">▷ Ver repetición</button>':''}
function showPause(message='La simulación se ha detenido.'){openModal('pause','Partida en pausa',`<p>${message}</p><button class="primary" data-command="resume">CONTINUAR <span>→</span></button>${highlightButton()}<button class="ghost" data-command="hangar" style="margin-top:12px;width:100%">Volver al hangar</button>`)}
function help(){openModal('help','Guía del piloto',`<p>Conduce como un vehículo de radiocontrol. Mantén el mecanismo hasta que la barra llegue a 100% y entra en contacto con tu rival. Recoge módulos al pasar por encima.</p><p>El turbo acumula calor: al llegar al límite se bloquea y vuelve al enfriarse. Alterna impulsos y pausas; la barra de calor permanece visible junto a cada piloto.</p><table class="guide"><thead><tr><th>Acción</th><th>P1</th><th>P2</th><th>Mando</th></tr></thead><tbody>${CONTROL_GUIDE.map(r=>`<tr>${r.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table><p>En celular usa el joystick y mantén los botones táctiles. Puedes activar los controles también con ratón.</p>`)}
function showSettings(){openModal('settings','Ajustes de experiencia',`<p>Personaliza el rendimiento y la conducción táctil. Puedes cambiar los controles sin alterar el equilibrio de la partida.</p><label class="option">Calidad gráfica <select data-setting="quality"><option value="auto">Adaptativa</option><option value="low">Bajo consumo</option><option value="high">Alta</option></select></label><label class="option">Límite de FPS <select data-setting="frameLimit"><option value="0">Automático</option><option value="30">30</option><option value="60">60</option></select></label><h3 class="settings-heading">Controles táctiles</h3><label class="option">Lado del joystick <select data-setting="touch.layout"><option value="right">Izquierda</option><option value="left">Derecha</option></select></label><label class="option">Anclaje del joystick <select data-setting="touch.style"><option value="fixed">Fijo</option><option value="floating">Flotante al tocar</option></select></label><label class="option range-option">Sensibilidad <input data-setting="touch.sensitivity" type="range" min="0.5" max="1.5" step="0.05" value="${settings.touch.sensitivity}"><output>${Math.round(settings.touch.sensitivity*100)}%</output></label><label class="option range-option">Zona muerta <input data-setting="touch.deadzone" type="range" min="0.05" max="0.35" step="0.01" value="${settings.touch.deadzone}"><output>${Math.round(settings.touch.deadzone*100)}%</output></label><label class="option range-option">Tamaño <input data-setting="touch.size" type="range" min="0.8" max="1.3" step="0.05" value="${settings.touch.size}"><output>${Math.round(settings.touch.size*100)}%</output></label><label class="option range-option">Opacidad <input data-setting="touch.opacity" type="range" min="0.45" max="1" step="0.05" value="${settings.touch.opacity}"><output>${Math.round(settings.touch.opacity*100)}%</output></label>${[['sound','Efectos de audio'],['voice','Narrador por voz (opcional)'],['captions','Subtítulos de la transmisión'],['humor','Humor del narrador'],['ambience','Motor y ambiente dinámico'],['music','Banda sonora original'],['effects','Partículas'],['motion','Movimiento de cámara']].map(([k,t])=>`<label class="option">${t}<input data-setting="${k}" type="checkbox" ${settings[k]?'checked':''}></label>`).join('')}<label class="option">Volumen general <select data-setting="volume"><option value="0">Silencio</option><option value="0.25">25%</option><option value="0.5">50%</option><option value="0.65">65%</option><option value="1">100%</option></select></label><button class="ghost" data-command="touch-reset" style="width:100%;margin-top:10px">Restablecer controles táctiles</button><p>Los cambios se guardan en este dispositivo. El modo flotante coloca el origen del joystick bajo el primer toque.</p><button class="primary" data-command="resume">APLICAR <span>✓</span></button>`);for(const k of ['quality','frameLimit','volume'])$('modal-content').querySelector(`[data-setting=${k}]`).value=String(settings[k]);$('modal-content').querySelector('[data-setting="touch.layout"]').value=settings.touch.layout;$('modal-content').querySelector('[data-setting="touch.style"]').value=settings.touch.style}
function finish(result, speak=true){
 finishResult=result;
 if(cup&&speak&&cup.record(result.winner)&&cup.kind==='campaign'&&result.winner===0){
  story.record(cup.wins);
  void saveStory();
 }
 const campaignLabels={won:'Capítulo superado',draw:'Empate · Repite el capítulo',lost:'La historia puede esperar',complete:'¡Campeón de la Fundición 9!'};
 const cupLabels={won:'Duelo superado',draw:'Empate · Repite el duelo',lost:'Fin de la copa',champion:'¡Campeón de la copa local!'};
 const label=cup?(cup.kind==='campaign'?(campaignLabels[cup.status]||scoreText(result,mode)):(cupLabels[cup.status]||scoreText(result,mode))):scoreText(result,mode);
 const names=game?.bots.map(b=>b.m.name)||chosen.map(i=>MECHS[i].name);
 const metrics=[['Impactos',s=>s.hits],['Daño virtual',s=>s.damage],['Módulos',s=>s.pickups||0],['Mejor racha',s=>s.bestCombo||0]];
 const runSummary=cup?.kind==='campaign'?`CAMPAÑA · ${cup.wins}/${CAMPAIGN_STAGES.length} capítulos · ${cup.stage.name}<br>${cup.status==='won'?cup.stage.victory:cup.status==='lost'?'El capítulo seguirá aquí cuando quieras volver.':cup.status==='complete'?cup.stage.victory:cup.stage.briefing}`:cup?`COPA LOCAL · ${cup.wins}/3 duelos superados · ${cup.stage.name}`:'';
 const runPanel=cup?`<p class="cup-result" data-cup-status="${cup.status}">${runSummary}</p><button class="primary" data-command="cup-next">${cup.action.toUpperCase()} <span>→</span></button>`:`<button class="primary" data-command="replay">REVANCHA <span>→</span></button>`;
 openModal('result',label,`<div class="result-match"><div class="result-pilot team-a"><small>P1</small><strong>${names[0]}</strong><b>${result.score[0]}</b></div><span class="result-versus">:</span><div class="result-pilot team-b"><small>${mode==='local'?'P2':'IA'}</small><strong>${names[1]}</strong><b>${result.score[1]}</b></div></div><div class="result-stats" role="table" aria-label="Estadísticas de ambos pilotos">${metrics.map(([name,metric])=>`<div role="row"><b role="cell">${Math.round(metric(result.stats[0]))}</b><span role="cell">${name}</span><b role="cell">${Math.round(metric(result.stats[1]))}</b></div>`).join('')}</div><p class="replay-note">${result.rounds} rondas · Resultado local, sin clasificación competitiva.</p>${runPanel}${cup?.kind==='campaign'?'<p data-story-status role="status" class="note"></p>':''}${highlightButton()}<button class="ghost" data-command="hangar" style="margin-top:12px;width:100%">Volver al hangar</button>`);
 if(cup?.kind==='campaign')updateStoryStatus();
 if(speak){game?.audio.result(result.winner);broadcast.emit('finish',{label});}
}

function showHighlight(){
 const clip=game?.replayBuffer?.clip();if(!clip||!['pause','result'].includes(modalKind))return;
 replayParent=modalKind;closeModal(false);
 openModal('highlight','Repetición de la arena',`<div class="replay-meta"><span>RONDA ${clip.round}</span><strong>${clip.damage?`Impacto registrado · ${clip.damage} HP`:'Últimos segundos registrados'}</strong></div><canvas class="replay-canvas" id="replay-canvas" aria-label="Repetición tridimensional registrada"></canvas><label class="replay-timeline"><span>Tiempo de reproducción</span><input id="replay-range" type="range" min="0" value="0" aria-label="Posición de la repetición"><output id="replay-time">0 s</output></label><div class="replay-actions"><button class="ghost" id="replay-toggle">Reproducir</button><button class="primary" data-command="back-highlight">Volver <span>→</span></button></div><p class="replay-note">Vista local a velocidad 0,75×. No altera la partida ni las recompensas.</p>`);
 try{replayViewer=createReplayView({canvas:$('replay-canvas'),range:$('replay-range'),toggle:$('replay-toggle'),clock:$('replay-time'),game,clip,motion:settings.motion});}catch{const parent=replayParent;closeHighlight();console.warn('Replay renderer unavailable',parent);}
}
function closeHighlight(){const parent=replayParent;replayViewer?.dispose();replayViewer=null;replayParent='';closeModal(false);if(parent==='result'&&finishResult)finish(finishResult,false);else showPause();}

function leaveFull(){expanded=false;app.classList.remove('expanded');if(document.fullscreenElement===app){leaving=true;document.exitFullscreen().catch(()=>{leaving=false})}$('fullscreen').setAttribute('aria-pressed','false')}
async function full(){if(expanded||document.fullscreenElement===app){leaveFull();return}try{if(!app.requestFullscreen)throw Error('unavailable');await app.requestFullscreen()}catch{expanded=true;app.classList.add('expanded')}$('fullscreen').setAttribute('aria-pressed','true')}
$('robots').addEventListener('click',e=>{const b=e.target.closest('[data-robot]');if(!b)return;const index=Number(b.dataset.robot);
 if(!chassisAvailable(index)){void notify('Desbloquea este chasis en Academia: '+courseNames[chassisRequirements[index]]+'.');return;}
 chosen[pilot]=index;renderSelection()});$('modes').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;selectMode(b.dataset.mode)});$('pilot-switch').addEventListener('click',e=>{const b=e.target.closest('[data-pilot]');if(b){pilot=Number(b.dataset.pilot);renderSelection()}});$('difficulty').addEventListener('change',()=>renderSelection(false));$('arena-select').addEventListener('change',()=>renderSelection(false));$('quick-practice').onclick=()=>{++modeRequest;ghostPractice=false;cup=null;mode='training';pilot=0;start()};$('start').onclick=start;$('pause').onclick=()=>showPause();$('help').onclick=help;$('settings').onclick=showSettings;$('camera').onclick=()=>{if(game)setCamera(!game.shared)};$('telemetry').onclick=toggleTelemetry;$('fullscreen').onclick=full;$('touch-toggle').onclick=()=>toggleTouch(!showTouch);$('close').onclick=()=>closeModal();$('modal-content').addEventListener('click',e=>{const b=e.target.closest('[data-command]');if(!b)return;if(b.dataset.command==='resume')closeModal();else if(b.dataset.command==='hangar')returnHangar();else if(b.dataset.command==='replay')start();else if(b.dataset.command==='cup-next'&&cup?.next())start();else if(b.dataset.command==='pact-sign')openFurnace();else if(b.dataset.command==='pact-decline')commitPact(false);else if(b.dataset.command==='highlight')showHighlight();else if(b.dataset.command==='back-highlight')closeHighlight();else if(b.dataset.command==='touch-reset'){settings.touch=normalizeTouchSettings();saveSettings();showSettings()}});$('modal-content').addEventListener('change',e=>{const k=e.target.dataset.setting;if(!k)return;if(k.startsWith('touch.')){settings.touch={...settings.touch,[k.slice(6)]:Number.isFinite(Number(e.target.value))?Number(e.target.value):e.target.value};settings.touch=normalizeTouchSettings(settings.touch);touch.configure(settings.touch);controls?.reset();$('touch-deck').dataset.layout=settings.touch.layout;$('touch-deck').style.setProperty('--touch-scale',settings.touch.size);$('touch-deck').style.setProperty('--touch-opacity',settings.touch.opacity);const output=e.target.parentElement.querySelector('output');if(output)output.value=`${Math.round(Number(e.target.value)*100)}%`}else settings[k]=e.target.type==='checkbox'?e.target.checked:['frameLimit','volume'].includes(k)?Number(e.target.value):e.target.value;saveSettings()});
function unlockGhost(remember = true) {
 if (remember) {
  foundSeal = true;
  try { sessionStorage.setItem('forja.seal.ix', '1'); } catch {}
 }
 document.querySelector('.service-terminal').open = true;
 document.querySelector('.showcase').setAttribute('data-ghost', '');
 $('ghost-practice').hidden = false;
 text($('service-status'), 'Turno recuperado. Puedes entrenar con el Eco. El sello IX abrirá otro contrato al llegar a la final.');
 if (!$('battle').hidden) text($('feed'), EASTER_EGG_MESSAGE);
}
$('service-code').addEventListener('submit', event => {
 event.preventDefault();
 const phrase = $('service-phrase').value.trim().toUpperCase();
 let code = createEasterEggState();
 for (const character of phrase) code = feedEasterEggKey(code, 'Key' + character);
 if (code.fired) unlockGhost();
 else text($('service-status'), 'Clave sin registro. Revisa la nota del turno.');
});
$('ghost-practice').onclick = () => {
 ghostPractice = true;
 cup = null;
 mode = 'training';
 pilot = 0;
 void start();
};
window.addEventListener('keydown',e=>{if(!e.target?.closest?.('input,select,textarea,[contenteditable]')&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey){easterEggState=feedEasterEggKey(easterEggState,e.code);if(easterEggState.fired)unlockGhost()}if(e.code==='Escape'){if(modalKind&&modalKind!=='result')closeModal();else if(game&&!modalKind&&!game.end)showPause()}if(modalKind&&e.key==='Tab'){const nodes=[...$('modal').querySelectorAll('button,input,select')].filter(n=>n.getClientRects().length&&!n.disabled);if(!nodes.length)return;if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}}});window.addEventListener('blur',()=>{controls?.reset();if(game&&!modalKind&&!game.end)showPause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){controls?.reset();if(game&&!modalKind&&!game.end)showPause()}});document.addEventListener('fullscreenchange',()=>{const active=document.fullscreenElement===app;$('fullscreen').setAttribute('aria-pressed',String(active||expanded));if(!active&&!leaving&&game&&!modalKind&&!game.end)showPause();leaving=false});window.addEventListener('pagehide', () => {
 ++matchGeneration;
 furnaceCleanup?.(); furnaceCleanup=undefined;
 audioSession.stopScene(pactAudioOwner);
 starting=false;
 stop();
 preview?.dispose();
 preview=null;
});
window.addEventListener('pageshow', event => {
 if (!event.persisted) return;
 if ($('battle').hidden) renderSelection();
 else returnHangar();
});
saveSettings();renderSelection();
const entry = new URLSearchParams(location.search);
void selectMode(entry.get('mode') ?? (entry.get('cup') === '1' ? 'cup' : null));
refreshFavorite();
void syncGarage();
for (const event of ['click', 'keydown']) window.addEventListener(event, () => {
 if (!$('hangar').hidden && settings.music && settings.sound) void audioSession.unlock();
}, { passive: true });
document.addEventListener('visibilitychange', updateHangarMusic);
