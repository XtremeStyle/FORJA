export const TUTORIAL=Object.freeze([
 {title:'Primero, conduce',detail:'Mueve el joystick o utiliza W/S y A/D. Avanza para superar este paso.'},
 {title:'Carga tu mecanismo',detail:'Mantén pulsado MECANISMO o F hasta llenar la barra de carga.'},
 {title:'Recoge un módulo',detail:'Conduce sobre un módulo disponible que puedas utilizar. Sus efectos se aplican automáticamente.'},
 {title:'Contacta con el rival',detail:'Mantén el mecanismo cargado y acércate al robot de práctica.'},
 {title:'Entrenamiento completado',detail:'Ya puedes intentar un duelo contra la IA o desafiar a otro piloto.'}
]);
export function trainingStep(progress,bot,stats,moved){if(progress===0&&moved)return 1;if(progress===1&&bot.charge>=.95)return 2;if(progress===2&&stats.pickups>0)return 3;if(progress===3&&stats.hits>0)return 4;return progress}
/** Device speech is optional. Invalidate old callbacks before canceling so a late event
 * cannot unduck the current utterance. Captions do not depend on speech availability. */
export class Narrator {
 constructor({speech=globalThis.speechSynthesis,make=globalThis.SpeechSynthesisUtterance,clock=()=>Date.now(),onSpeaking=()=>{}}={}) {
  this.speech=speech;this.make=make;this.clock=clock;this.onSpeaking=onSpeaking;
  this.enabled=false;this.volume=.65;this.last=-Infinity;this.recent='';this.token=0;
 }
 speak(text,{priority=false}={}) {
  if(!this.enabled||!this.speech||!this.make||!text)return false;
  const now=this.clock();
  if(!priority&&(now-this.last<4200||text===this.recent&&now-this.last<15000||this.speech.speaking||this.speech.pending))return false;
  try {
   if(priority)this.stop();
   const token=++this.token,message=new this.make(text);
   message.lang='es-CO';message.rate=.97;message.pitch=.88;message.volume=Math.max(0,Math.min(1,this.volume*.8));
   message.onstart=()=>{if(token===this.token)this.onSpeaking(true)};
   message.onend=message.onerror=()=>{if(token===this.token)this.onSpeaking(false)};
   this.speech.speak(message);this.last=now;this.recent=text;return true;
  }catch{this.stop();return false;}
 }
 stop(){++this.token;try{this.speech?.cancel()}catch{}this.onSpeaking(false);}
 reset(){this.stop();this.last=-Infinity;this.recent='';}
}

const personalities=Object.freeze({
 ATLAS:['El peso pesado de la liga.','Atlas no tiene prisa. Tiene presencia.'],
 LYNX:['Rapidez y reflejos en pista.','Lynx parece tener una reunión en cinco minutos.'],
 VOLT:['Energía al máximo.','Volt promete no disparar el recibo de luz.'],
 SPECTER:['Precisión bajo los focos.','Specter: sigiloso, excepto cuando entra en escena.']
});
const pickupLines=Object.freeze({
 repair:'Reparación activa.',shield:'Égida activa.',charge:'Pulso activo.',nitro:'Nitro activo.'
});
const roundNames=['Primera ronda.','Segunda ronda.','Tercera ronda.'];
/** Bounded, event-driven broadcast. Only accepted events produce a caption/voice.
 * No polling, queues, random rewards, or influence on simulation. */
export class Broadcast {
 constructor({clock=()=>Date.now(),output=()=>{}}={}){this.clock=clock;this.output=output;this.humor=true;this.reset();}
 reset(){this.last=-Infinity;this.lastPriority=-Infinity;this.recent='';this.turn=0;}
 emit(kind,data={}){
  const now=this.clock();let line='',voiceLine='',priority=false;
  switch(kind){
   case 'round': {const first=data.names?.[0],second=data.names?.[1];if(!Object.hasOwn(personalities,first)||!Object.hasOwn(personalities,second))return false;const round=roundNames[(data.round||1)-1]||'Nueva ronda.';line=`${round} ${first} frente a ${second}. ${personalities[first][this.humor&&this.turn++%2===1?1:0]}`;voiceLine=`${first} frente a ${second}.`;priority=true;break;}
   case 'go':line=data.training?'Práctica en marcha. Domina los controles.':'¡Comienza el duelo!';priority=true;break;
   case 'roundEnd':line=data.label;priority=true;break;
   case 'finish':line=data.label;priority=true;break;
   case 'training':line='Entrenamiento completado. ¡Buen trabajo, piloto!';priority=true;break;
   case 'impact':{
    if(!Object.hasOwn(personalities,data.name))return false;
    if(data.ko){line=`${data.name} queda fuera de combate.`;priority=true;}
    else if(data.critical){line=`${data.name}: blindaje bajo. ${this.humor?'¿Quién pidió la revisión técnica?':'Atención a los indicadores.'}`;}
    else line=this.humor?`${data.name} acusa el contacto. Los tornillos piden vacaciones.`:`Impacto sobre ${data.name}.`;
    break;}
   case 'pickup':if(!Object.hasOwn(pickupLines,data.id)||![0,1].includes(data.player))return false;line=`Piloto ${data.player+1}. ${pickupLines[data.id]}`;break;
   case 'streak':if(![0,1].includes(data.player)||!Number.isInteger(data.count)||data.count<2)return false;line=`Piloto ${data.player+1}: racha de ${data.count}.`;break;
   case 'arenaWarning':line='Sobrecarga de arena en seis segundos. Prepara tu siguiente impulso.';voiceLine='Sobrecarga de arena en seis segundos.';priority=true;break;
   case 'overheat':if(![0,1].includes(data.player))return false;line=`Piloto ${data.player+1}: temperatura crítica. El turbo se bloquea mientras enfría.`;voiceLine=`Piloto ${data.player+1}: turbo bloqueado por temperatura.`;priority=true;break;
   default:return false;
  }
  if(typeof line!=='string'||!line||line.length>180)return false;
  if(!priority&&(now-this.last<4200||now-this.lastPriority<3000))return false;
  if(line===this.recent&&now-this.last<15000)return false;
  this.last=now;if(priority)this.lastPriority=now;this.recent=line;
  this.output(line,{priority,kind,voiceLine:voiceLine||line});return true;
 }
}

/** Short transition on visible UI only, never waits or blocks controls. */
export function revealScene(element,motion=true){
 if(!motion||!element||typeof element.animate!=='function')return null;
 try{return element.animate([{opacity:.72,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'ease-out'});}catch{return null;}
}
export function scoreText(result,mode){return result.winner<0?'Empate técnico':result.winner===0?'Victoria de P1':mode==='local'?'Victoria de P2':'Victoria de la IA'}

export const CUP_STAGES=Object.freeze([
 Object.freeze({name:'Clasificatoria',difficulty:'easy',arena:0,opponent:1}),
 Object.freeze({name:'Semifinal',difficulty:'normal',arena:1,opponent:2}),
 Object.freeze({name:'Final',difficulty:'hard',arena:2,opponent:3})
]);
/** In-memory arcade cup; never a server result or source of XP. */
export class LocalCup {
 constructor(){this.index=0;this.wins=0;this.status='ready';}
 get stage(){return CUP_STAGES[this.index];}
 begin(){if(this.status!=='ready')return false;this.status='playing';return true;}
 record(winner){if(this.status!=='playing'||![-1,0,1].includes(winner))return false;if(winner===0){this.wins++;this.status=this.index===CUP_STAGES.length-1?'champion':'won';}else this.status=winner===-1?'draw':'lost';return true;}
 next(){if(this.status==='won'){this.index++;this.status='ready';return true;}if(this.status==='draw'){this.status='ready';return true;}if(['lost','champion'].includes(this.status)){this.index=0;this.wins=0;this.status='ready';return true;}return false;}
 get action(){return {won:'Siguiente duelo',draw:'Repetir duelo',lost:'Reiniciar copa',champion:'Nueva copa'}[this.status]||'';}
}

export const CAMPAIGN_STAGES=Object.freeze([
 Object.freeze({name:'Turno de noche',difficulty:'easy',arena:0,opponent:4,briefing:'La Fundición 9 encendió su liga de mantenimiento. Tu primer rival, KESTREL, cree que el manual de seguridad es una sugerencia.',victory:'La cuadrilla te presta una llave ceremonial. No abre nada, pero da mucha confianza.'}),
 Object.freeze({name:'Luces de emergencia',difficulty:'normal',arena:1,opponent:6,briefing:'Un corte de energía dejó el Hangar Neón en modo espectáculo. HARRIER patrulla el tablero y exige que alguien apague la música.',victory:'La energía vuelve. La música no: ahora suena una versión de ascensor, por orden del comité.'}),
 Object.freeze({name:'Auditoría final',difficulty:'hard',arena:2,opponent:7,briefing:'El supervisor BULLDOZER cerró el hangar por exceso de confianza. La inspección final empieza cuando suene la campana.',victory:'Auditoría aprobada. El informe recomienda más descansos y menos discursos del supervisor.'}),
 Object.freeze({name:'La herrumbre despierta',difficulty:'normal',arena:0,opponent:5,briefing:'Una pieza rechazada vuelve a pasar el control de calidad. GAVILÁN custodia el acceso a las líneas inferiores de la Fundición.',victory:'El elevador baja por primera vez en veinte años. Tiene pegada una disculpa por la demora.'}),
 Object.freeze({name:'El turno sin nombre',difficulty:'hard',arena:1,opponent:1,briefing:'Las pantallas del Hangar Neón muestran un turno sin registro. LYNX deslumbra en la penumbra mientras buscas la consola que lo abrió.',victory:'La consola imprime una invitación. La firma de la gerencia parece tener cuernos.'}),
 Object.freeze({name:'Campana de cierre',difficulty:'hard',arena:2,opponent:0,briefing:'Rechaza el contrato y disputa el cierre oficial contra ATLAS. Tu nombre ya figura en la lista de aspirantes por derecho propio.',victory:'La Fundición registra tu victoria en el acta oficial. El sindicato exige que la campana suene una sola vez.'})
]);
const PACT_STAGE = Object.freeze({
 name:'La última cláusula',difficulty:'hard',arena:2,opponent:3,
 briefing:'La firma libera a la Sombra de la Fundición. Su máquina golpea antes de que empiece a sonar el eco.',
 victory:'La Sombra devuelve la firma tachada. Tu piloto conserva la victoria y el contrato queda sin efecto.'
});

/** Personal story run. Results never grant XP, ranking, or inventory. */
export class LocalCampaign {
 constructor(completed = 0) {
  this.kind='campaign';
  this.index=Number.isInteger(completed) && completed >= 0 && completed < CAMPAIGN_STAGES.length ? completed : 0;
  this.wins=this.index;
  this.status='ready';
  this.pact=null;
 }
 get needsPact(){return this.index===CAMPAIGN_STAGES.length-1 && this.pact===null;}
 choosePact(signed){
  if(this.status!=='ready' || !this.needsPact || typeof signed!=='boolean')return false;
  this.pact=signed;
  return true;
 }
 get stage(){return this.pact ? PACT_STAGE : CAMPAIGN_STAGES[this.index];}
 begin(){if(this.status!=='ready')return false;this.status='playing';return true;}
 record(winner){if(this.status!=='playing'||![-1,0,1].includes(winner))return false;if(winner===0){this.wins++;this.status=this.index===CAMPAIGN_STAGES.length-1?'complete':'won';}else this.status=winner===-1?'draw':'lost';return true;}
 next(){if(this.status==='won'){this.index++;this.status='ready';return true;}if(this.status==='draw'||this.status==='lost'){this.status='ready';return true;}if(this.status==='complete'){this.index=0;this.wins=0;this.status='ready';this.pact=null;return true;}return false;}
 get action(){return {won:'Siguiente capítulo',draw:'Repetir capítulo',lost:'Reintentar capítulo',complete:'Jugar campaña otra vez'}[this.status]||'';}
}
