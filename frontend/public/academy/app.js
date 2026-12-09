import { iconMarkup, inviteToLogin, notify } from '../assets/alerts.js';
import { mountSceneryAudio } from '../assets/scenery-audio.js';
import {CHALLENGES,COMMANDS,simulate,compile,validLeagueProfile} from './challenges.js';
const $=id=>document.getElementById(id);const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let challenge=CHALLENGES[0],program=[],progress=null,running=false,verifying=false,runId=0,activeStep=-1;
let playback;
const params=new URLSearchParams(location.search),leagueMode=params.get('league')==='1';
const drafts = new Map();
function draftKey(id) { return 'forja-circuit:' + (leagueMode ? 'competition:' : 'practice:') + id; }
function loadDraft(challenge) {
 if (drafts.has(challenge.id)) return [...drafts.get(challenge.id)];
 try {
  const saved = JSON.parse(sessionStorage.getItem(draftKey(challenge.id)) || '[]');
  if (Array.isArray(saved) && saved.length <= challenge.limit &&
      saved.every(command => typeof command === 'string' && Object.hasOwn(COMMANDS, command) && (challenge.advanced || !COMMANDS[command].advanced))) {
   return saved;
  }
 } catch { /* A draft is optional. The editor still works without storage. */ }
 return [];
}
function saveDraft() {
 drafts.set(challenge.id, [...program]);
 try { sessionStorage.setItem(draftKey(challenge.id), JSON.stringify(program)); } catch {}
}

if(leagueMode){document.body.classList.add('league-mode');challenge=CHALLENGES.find(c=>c.id===params.get('challenge'))||CHALLENGES[0];$('league-banner').hidden=false;$('run').textContent='▶ Validar intento';$('intro-title').textContent='Championship';$('intro-description').textContent='Resuelve los circuitos con el menor número de pasos ejecutados. Tu mejor marca se guarda por separado de la experiencia de Academy.';$('progress-heading').textContent='REGISTRO DE COMPETICIÓN';$('xp-label').textContent='PASOS TOTALES';$('level-label').textContent='VISIBILIDAD';}
if (leagueMode) challenge = CHALLENGES[0];
program = loadDraft(challenge);
function available(candidate) {
 if (leagueMode) return Boolean(progress);
 const index = CHALLENGES.indexOf(candidate);
 if (index === 0) return true;
 const completed = new Set(progress?.completed);
 return completed.has(candidate.id) || CHALLENGES.slice(0, index).every(level => completed.has(level.id));
}
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
const say=(text,kind='')=>{$('message').textContent=text;$('message').dataset.kind=kind;};
async function api(path='',data){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000),options={credentials:'same-origin',signal:controller.signal,headers:{Accept:'application/json'}};if(data){options.method='POST';options.headers['Content-Type']='application/json';options.headers['X-Forja-Client']='1';options.body=JSON.stringify(data);}try{const r=await fetch((leagueMode?'/api/championship':'/api/academy')+(leagueMode&&path===''?'/me':leagueMode&&path==='/complete'?'/submit':path),options);const body=await r.json();if(!r.ok)throw Object.assign(Error(body.message||'Solicitud rechazada'),{status:r.status});return body;}finally{clearTimeout(timer);}}
function validProgress(p){if(leagueMode)return validLeagueProfile(p);return !!p&&Array.isArray(p.completed)&&new Set(p.completed).size===p.completed.length&&p.completed.every(id=>CHALLENGES.some(c=>c.id===id))&&Number.isInteger(p.xp)&&p.xp===p.completed.reduce((sum,id)=>sum+CHALLENGES.find(c=>c.id===id).xp,0)&&p.level===1+Math.floor(p.xp/150);}
function renderProgress(){ $('xp').textContent=leagueMode?(progress?.totalSteps??'—'):(progress?.xp??'—');$('level').textContent=leagueMode?(progress?(progress.visible?'Pública':'Privada'):'—'):(progress?.level??'—');$('done').textContent=`${leagueMode?(progress?.solved??0):(progress?.completed.length??0)} / ${CHALLENGES.length}`;$('account').textContent=progress?(leagueMode?'Solo se guarda tu mejor marca.':'Tu progreso se conserva en SQL.'):(leagueMode?'Modo invitado · práctica sin clasificación.':'Modo invitado · juega el primer circuito. Crea tu cuenta para avanzar.');$('academy-login').hidden=!!progress;renderChallenges();}
function renderChallenges(){const list=$('challenges');list.replaceChildren();CHALLENGES.forEach((c,i)=>{const button=make('button',undefined,'challenge');button.type='button';button.dataset.challenge=c.id;button.setAttribute('aria-pressed',String(c===challenge));button.disabled=running;const unlocked=available(c);button.classList.toggle('locked',!unlocked);const text=make('span');text.append(make('strong',c.name),make('small',`${c.size} × ${c.size} · ${!unlocked?(progress?'Circuito anterior requerido':'Requiere cuenta'):(leagueMode?'Prueba':c.xp+' XP')}`));button.append(make('span','0'+(i+1),'index'),text,make('span',(leagueMode?progress?.bests.some(b=>b.challenge===c.id):progress?.completed.includes(c.id))?'✓':'◇','check'));if(!unlocked)button.lastElementChild.innerHTML=iconMarkup('lock');
button.onclick=()=>select(c);list.append(button);});}
function renderBoard(){const b=$('board'),checkpoints=challenge.checkpoints||[];b.replaceChildren();b.style.setProperty('--n',challenge.size);for(let y=0;y<challenge.size;y++)for(let x=0;x<challenge.size;x++){const cell=make('div',undefined,'cell');cell.dataset.cell=`${x},${y}`;if(challenge.blocked.includes(cell.dataset.cell))cell.classList.add('wall');if(x===challenge.goal[0]&&y===challenge.goal[1])cell.classList.add('goal');const checkpoint=checkpoints.findIndex(([cx,cy])=>cx===x&&cy===y);if(checkpoint>=0){cell.classList.add('checkpoint');cell.dataset.checkpoint=String(checkpoint+1);}b.append(cell);}position({x:challenge.start[0],y:challenge.start[1],d:challenge.start[2],checkpoint:0});}
function position(f){const b=$('board'),cell=b.querySelector(`[data-cell="${f.x},${f.y}"]`),checkpoints=challenge.checkpoints||[],found=Math.min(f.checkpoint||0,checkpoints.length);cell.classList.add('visited');for(let i=0;i<found;i++)b.querySelector(`[data-cell="${checkpoints[i].join(',')}"]`)?.classList.add('checkpoint-collected');const status=$('checkpoint-status');status.hidden=!checkpoints.length;if(checkpoints.length)status.textContent=`Balizas activadas: ${found} de ${checkpoints.length}`;const existing=b.querySelector('.robot-marker');const icon=existing||make('span',undefined,'robot-marker');icon.style.setProperty('--angle',`${f.d*90}deg`);if(!existing)icon.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2 43 18V41L24 46 5 41V18Z" fill="#211a16" stroke="#f6b779" stroke-width="2"/><path d="M24 6 33 18H28V27H20V18H15Z" fill="#ffcf93"/><rect x="11" y="30" width="26" height="9" rx="2" fill="#f0a163"/><path d="M7 22V35M41 22V35" stroke="#86e0cf" stroke-width="3"/></svg>';cell.append(icon);const route=checkpoints.map(([x,y],i)=>`Baliza ${i+1} columna ${x+1}, fila ${y+1}`).join('; ');b.setAttribute('aria-label',`Robot en columna ${f.x+1}, fila ${f.y+1}, orientado hacia ${['arriba','derecha','abajo','izquierda'][f.d]}. ${route?route+'. ':''}Meta: columna ${challenge.goal[0]+1}, fila ${challenge.goal[1]+1}.`);}
function renderProgram(){const list=$('sequence');list.replaceChildren();if(!program.length)list.append(make('p','Tu programa aparecerá aquí.','empty'));program.forEach((cmd,i)=>{const item=make('button',undefined,'block');item.type='button';item.dataset.kind=COMMANDS[cmd].kind;item.dataset.index=String(i);item.setAttribute('aria-label',`Eliminar paso ${i+1}: ${COMMANDS[cmd].name}`);item.disabled=running;item.classList.toggle('active',i===activeStep);item.append(make('span',String(i+1).padStart(2,'0')),make('b',COMMANDS[cmd].symbol),make('strong',COMMANDS[cmd].name));item.onclick=()=>{if(running)return;program.splice(i,1);activeStep=-1;saveDraft();renderBoard();renderProgram();(list.querySelectorAll('button')[Math.min(i, program.length-1)] || $('commands').querySelector('button')).focus();};list.append(item);});$('limit').textContent=`${program.length} / ${challenge.limit}`;$('run').disabled=verifying||!compile(challenge,program)||!!playback?.automatic;$('step').disabled=$('run').disabled;$('stop').disabled=!running||verifying;$('clear').disabled=running||!program.length;for(const btn of $('commands').children){btn.hidden=!!COMMANDS[btn.dataset.command].advanced&&!challenge.advanced;btn.disabled=running||program.length>=challenge.limit;}const compiled=compile(challenge,program);$('expanded').textContent=compiled?`${compiled.steps.length} pasos simulados`:program.length ? 'Revisa los bloques y cierra los ciclos para ejecutar.' : 'Añade un bloque para empezar.';$('advanced-hint').hidden=!challenge.advanced;}
function highlightStep(index){const list=$('sequence');list.querySelector('.active')?.classList.remove('active');list.querySelector(`[data-index="${index}"]`)?.classList.add('active');}
function select(c){if(running)return;if(!available(c)){if(progress)void notify('Completa los circuitos anteriores.');else void inviteToLogin();return;}if(c===challenge)return;saveDraft();challenge=c;program=loadDraft(c);activeStep=-1;renderChallenge();$('challenges').querySelector(`[data-challenge="${c.id}"]`)?.focus();say(program.length ? 'Recuperaste tu programa de este circuito.' : 'Agrega instrucciones para empezar.');}
function renderChallenge(){$('challenge-name').textContent=challenge.name;$('challenge-description').textContent=challenge.description;$('reward').textContent=leagueMode?'MEJOR MARCA':`${challenge.xp} XP`;$('board').closest('.simulator').classList.remove('success','error');renderChallenges();renderBoard();renderProgram();}
for(const [cmd,desc] of Object.entries(COMMANDS)){const button=make('button',undefined,'command');button.type='button';button.dataset.command=cmd;button.dataset.kind=desc.kind;button.append(make('b',desc.symbol),make('span',desc.name));button.onclick=()=>{if(running||program.length>=challenge.limit)return;program.push(cmd);activeStep=-1;saveDraft();renderBoard();renderProgram();};$('commands').append(button);}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function begin() {
 const result = simulate(challenge, program);
 if (result.reason === 'invalid') return null;
 const run = { result, next: 1, id: ++runId, automatic: false };
 playback = run;
 running = true;
 activeStep = -1;
 renderChallenges();
 renderBoard();
 renderProgram();
 $('board').closest('.simulator').classList.remove('success', 'error');
 return run;
}

function showFrame(result, index) {
 const frame = result.frames[index];
 activeStep = frame.index;
 position(frame);
 highlightStep(activeStep);
 $('expanded').textContent = `Paso ${index} / ${result.frames.length - 1}`;
 if (frame.decision) {
  say(frame.decision === 'clear' ? 'Sensor: libre → avanzar' : 'Sensor: bloqueado → girar a la derecha');
 }
}

async function finish(run) {
 const { id, result } = run;
 const simulator = $('board').closest('.simulator');
 try {
  if (!result.ok) {
   simulator.classList.add('error');
   if (result.reason === 'collision') {
    activeStep = result.failedIndex;
    say(`El bloque ${activeStep + 1} intentó avanzar hacia una casilla bloqueada o fuera del tablero.`, 'error');
    const blocked = $('board').querySelector(`[data-cell="${result.blocked.join(',')}"]`);
    blocked?.classList.add('collision-cell');
   } else {
    say(result.reason === 'objective'
     ? 'Llegaste a la meta. Falta cumplir el objetivo descrito en el circuito.'
     : 'El robot terminó el programa antes de llegar a la meta.', 'error');
   }
   return;
  }

  simulator.classList.add('success');
  if (!progress) {
   say(leagueMode ? 'Meta alcanzada. Inicia sesión para registrar tu marca.' :
    'Meta alcanzada. Inicia sesión para guardar el circuito completado.', 'ok');
   return;
  }
  verifying = true;
  renderProgram();
  say('Meta alcanzada. Validando el recorrido…');
  const reply = await api('/complete', { challenge: challenge.id, program: program.join(',') });
  if (id !== runId) return;
  const next = leagueMode ? reply.profile : reply.progress;
  if (!validProgress(next)) throw Error('Respuesta inválida.');
  progress = next;
  renderProgress();
  if (!leagueMode && reply.newlyCompleted) void notify('Circuito verificado', 'success');
  say(leagueMode
    ? reply.improved ? `Nueva marca verificada: ${reply.steps} pasos.` : `Intento verificado: ${reply.steps} pasos.`
    : reply.newlyCompleted ? `Circuito verificado. +${challenge.xp} XP.` : 'Circuito verificado. La experiencia ya está registrada.', 'ok');
 } catch (error) {
  if (id !== runId) return;
  if (error.status === 401) { progress = null; renderProgress(); }
  say('Se completó la ruta en pantalla. El servidor no pudo guardar el recorrido. Intenta de nuevo.', 'error');
 } finally {
  if (id === runId) {
   playback = undefined;
   running = false;
   verifying = false;
   renderProgram();
   renderChallenges();
  }
 }
}

async function execute(automatic) {
 if (verifying || playback?.automatic) return;
 if (!available(challenge)) { if (!progress) void inviteToLogin(); return; }
 const run = playback ?? begin();
 if (!run) return;
 run.automatic = automatic;
 renderProgram();
 if (automatic) say('Ejecutando secuencia…');
 else say('Pulsa «Paso a paso» para ejecutar el siguiente bloque.');
 do {
  if (automatic && run.next < run.result.frames.length) await sleep(reduced ? 10 : 180);
  if (run.id !== runId) return;
  if (run.next < run.result.frames.length) showFrame(run.result, run.next++);
 } while (automatic && run.next < run.result.frames.length);
 if (run.next >= run.result.frames.length) await finish(run);
}

function stop() {
 ++runId;
 playback = undefined;
 running = false;
 verifying = false;
 activeStep = -1;
}

$('clear').onclick = () => {
 if (running) return;
 program = [];
 activeStep = -1;
 saveDraft();
 renderChallenge();
 say('Secuencia limpia.');
};
$('run').onclick = () => void execute(true);
$('step').onclick = () => void execute(false);
$('stop').onclick = () => {
 if (!running || verifying) return;
 stop();
 renderChallenge();
 say('Programa detenido. Los bloques siguen en el editor.');
};
addEventListener('pagehide', stop);
addEventListener('pageshow', event => {
 if (event.persisted) {
  renderChallenge();
  say('Listo para ejecutar.');
  void refreshProgress();
 }
});
async function refreshProgress() {
 try {
  const value = await api();
  if (!validProgress(value)) throw Error('Respuesta inválida.');
  progress = value;
  if (leagueMode) {
   const requested = CHALLENGES.find(level => level.id === params.get('challenge'));
   if (requested && available(requested) && requested !== challenge && !running) select(requested);
  }
 } catch {
  progress = null;
 }
 renderProgress();
}
renderChallenge();
void refreshProgress();

mountSceneryAudio('academy');
