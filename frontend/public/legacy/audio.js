/** Original procedural sound design for fictional arcade robots. No network/audio downloads. */
const tone=(from,to,duration,gain,type='triangle',delay=0)=>({kind:'tone',from,to,duration,gain,type,delay});
const noise=(from,to,duration,gain,delay=0)=>({kind:'noise',from,to,duration,gain,delay});
export const SOUND_CUES=Object.freeze({
 hit:[tone(185,42,.17,.21),noise(3600,420,.13,.13)],
 heavy:[tone(95,30,.43,.25,'sine'),noise(5200,370,.32,.17),tone(360,76,.21,.085,'triangle',.035)],
 action:[tone(78,220,.27,.07,'sawtooth'),noise(2100,730,.21,.04)],
 atlas:[tone(88,54,.25,.12,'triangle'),tone(310,105,.12,.075,'sine',.06),noise(1800,480,.19,.06,.04)],
 lynx:[tone(150,460,.19,.075,'triangle'),tone(550,780,.12,.045,'sine',.06),noise(3300,950,.15,.045)],
 volt:[tone(90,320,.27,.065,'triangle'),tone(420,680,.21,.065,'sine',.06),tone(920,610,.11,.03,'sine',.09)],
 specter:[noise(2400,540,.26,.075),tone(110,245,.19,.095,'triangle'),tone(370,160,.14,.055,'sine',.08)],
 recover:[tone(220,410,.20,.1),tone(410,620,.19,.09,'sine',.09)],
 win:[tone(261,261,.38,.08,'triangle'),tone(329,329,.38,.07,'triangle',.10),tone(392,392,.38,.07,'triangle',.20),tone(523,523,.45,.07,'triangle',.32)],
 repair:[tone(330,440,.20,.10,'sine'),tone(440,660,.25,.10,'sine',.10),tone(660,880,.28,.07,'sine',.19)],
 shield:[tone(140,280,.35,.09,'sine'),tone(560,420,.28,.09,'triangle'),noise(1400,450,.25,.035)],
 charge:[tone(270,560,.24,.09,'triangle'),tone(560,1120,.22,.075,'sine',.10)],
 nitro:[noise(660,2900,.32,.09),tone(95,410,.33,.11,'triangle')],
 combo:[tone(490,735,.18,.08),tone(735,980,.20,.065,'sine',.09)],
 tick:[tone(440,350,.12,.085,'sine')],
 go:[tone(110,55,.40,.18,'sine'),tone(392,523,.28,.095,'triangle'),noise(2400,500,.28,.07)],
 critical:[tone(260,185,.19,.065,'triangle'),tone(260,185,.19,.065,'triangle',.26)],
 turbo:[noise(500,1700,.28,.07),tone(72,210,.30,.10,'triangle')]
});
const audioClamp=(v,min,max)=>Math.min(max,Math.max(min,Number.isFinite(v)?v:min));
export class AudioFX {
 constructor({contextFactory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),volume=.65,ambience=true,music=true}={}){this.createContext=contextFactory;this.ctx=null;this.master=null;this.noiseBuffer=null;this._enabled=true;this._volume=audioClamp(volume,0,1);this.ambience=!!ambience;this.music=!!music;this.score=null;this.scene='idle';this.paused=false;this.active=new Set();this.last=new Map();this.motor=null;this.closed=false;this.maxCues=8;this.narrating=false;this.sceneAt=0;this.chord=-1;}
 get enabled(){return this._enabled} set enabled(value){this._enabled=!!value;this.updateGain();}
 get volume(){return this._volume} set volume(value){this._volume=audioClamp(Number(value),0,1);this.updateGain();}
 updateGain(){if(this.master&&this.ctx){this.master.gain.setTargetAtTime(this.enabled&&!this.paused?this.volume:0,this.ctx.currentTime,.035);}}
 start(){if(!this.enabled||this.closed)return false;try{if(!this.ctx){this.ctx=this.createContext();const c=this.ctx;this.master=c.createGain();this.master.gain.value=this.paused?0:this.volume;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-15;limiter.knee.value=14;limiter.ratio.value=6;this.master.connect(limiter).connect(c.destination);this.noiseBuffer=c.createBuffer(1,Math.ceil(c.sampleRate*.5),c.sampleRate);let data=this.noiseBuffer.getChannelData(0),last=0;for(let i=0;i<data.length;i++){last=.16*(Math.random()*2-1)+.84*last;data[i]=last*2.5;}}if(this.ctx.state==='suspended')this.ctx.resume?.().catch(()=>{});this.updateGain();return true}catch{return false}}
 setPaused(value){this.paused=!!value;this.updateGain();if(this.paused){this.setNarrating(false);this.setDrive(0,0);this.setScene('idle',0);}}
 play(kind,{pan=0}={}){const parts=SOUND_CUES[kind];if(!parts||!this.enabled||this.paused||!this.ctx||this.closed||this.active.size>=this.maxCues)return false;const c=this.ctx,n=c.currentTime,previous=this.last.get(kind)??-Infinity;if(n-previous<.085)return false;this.last.set(kind,n);const bus=c.createGain();const panner=c.createStereoPanner?.();if(panner){panner.pan.value=audioClamp(pan,-.75,.75);bus.connect(panner).connect(this.master);}else bus.connect(this.master);const group={bus,panner,sources:[]};this.active.add(group);let remaining=parts.length;for(const p of parts){const at=n+p.delay,end=at+p.duration;const g=c.createGain();g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(p.gain,at+Math.min(.013,p.duration*.2));g.gain.exponentialRampToValueAtTime(.0001,end);g.connect(bus);let source,filter;if(p.kind==='noise'){source=c.createBufferSource();source.buffer=this.noiseBuffer;filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(p.from,at);filter.frequency.exponentialRampToValueAtTime(p.to,end);source.connect(filter).connect(g);}else{source=c.createOscillator();source.type=p.type;source.frequency.setValueAtTime(p.from,at);source.frequency.exponentialRampToValueAtTime(p.to,end);source.connect(g);}group.sources.push(source);source.onended=()=>{source.disconnect();filter?.disconnect();g.disconnect();if(--remaining===0){bus.disconnect();panner?.disconnect();this.active.delete(group);}};source.start(at);source.stop(end);}return true;}
 setDrive(speed,charge){if(!this.ctx||this.closed)return;const c=this.ctx,n=c.currentTime,enabled=this.ambience&&this.enabled&&!this.paused;const amount=enabled?audioClamp(speed,0,1):0;const energy=enabled?audioClamp(charge,0,1):0;if(!this.motor&&amount+energy>.015){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='triangle';o.frequency.value=65;g.gain.value=0;f.type='lowpass';f.frequency.value=220;o.connect(f).connect(g).connect(this.master);o.start();this.motor={o,g,f};}if(this.motor){this.motor.o.frequency.setTargetAtTime(63+amount*100+energy*35,n,.08);this.motor.f.frequency.setTargetAtTime(180+amount*270,n,.08);this.motor.g.gain.setTargetAtTime(amount*.032+energy*.012,n,.09);}}
 /** Duck only the musical layer while speech is actually playing. */
 setNarrating(value){this.narrating=!!value;if(this.score&&this.ctx&&!this.closed)this.score.duck.gain.setTargetAtTime(this.narrating?.30:1,this.ctx.currentTime,this.narrating?.055:.20);}
 /** Three continuous voices, tuned at scene/chord changes, no samples or timers. */
 setScene(scene,intensity=0){
  if(!this.ctx||this.closed)return;
  const c=this.ctx,n=c.currentTime,level=this.music&&this.enabled&&!this.paused&&['countdown','active','between'].includes(scene)?1:0;
  if(scene!==this.scene){this.sceneAt=n;this.chord=-1;}
  if(!this.score&&level){
   const g=c.createGain(),f=c.createBiquadFilter(),duck=c.createGain();g.gain.value=0;f.type='lowpass';f.frequency.value=420;duck.gain.value=this.narrating?.30:1;g.connect(f).connect(duck).connect(this.master);
   const voices=[0,1,2].map((_,i)=>{const o=c.createOscillator(),v=c.createGain();o.type=i===0?'sine':'triangle';o.frequency.value=55*[1,1.5,2.003][i];v.gain.value=[.52,.28,.20][i];o.connect(v);const p=c.createStereoPanner?.();if(p){p.pan.value=[0,-.45,.45][i];v.connect(p).connect(g)}else v.connect(g);o.start();return {o,v,p}});
   this.score={g,f,duck,voices};this.chord=-1;
  }
  if(this.score){
   const elapsed=Math.max(0,n-this.sceneAt),a=audioClamp(intensity,0,1);
   // A restrained four-chord arc; intensity changes dynamics, never game time.
   const chord=scene==='active'?Math.floor(elapsed/6)%4:scene==='between'?4:0;
   const roots=[55,49,65.406,58.27,65.406];
   if(chord!==this.chord){this.score.voices.forEach((v,i)=>v.o.frequency.setTargetAtTime(roots[chord]*[1,1.5,2.003][i],n,.22));this.chord=chord;}
   const pulse=scene==='active'?.86+.14*(.5+.5*Math.cos(elapsed*Math.PI*2*.75)):1;
   this.score.g.gain.setTargetAtTime(level*pulse*(scene==='countdown'?.045:scene==='between'?.035:.027+a*.025),n,.19);
   this.score.f.frequency.setTargetAtTime(300+a*360,n,.22);
  }
  this.scene=scene;
 }
 dispose(){if(this.closed)return;this.closed=true;this.enabled=false;for(const group of this.active)for(const s of group.sources)try{s.stop()}catch{};if(this.motor)try{this.motor.o.stop()}catch{};if(this.score)for(const v of this.score.voices)try{v.o.stop()}catch{};this.ctx?.close?.().catch(()=>{});this.active.clear();this.motor=null;this.score=null;}
}
