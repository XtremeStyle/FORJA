/** Original procedural sound design for fictional arcade robots. No network/audio downloads. */
const tone=(from,to,duration,gain,type='triangle',delay=0)=>({kind:'tone',from,to,duration,gain,type,delay});
const noise=(from,to,duration,gain,delay=0)=>({kind:'noise',from,to,duration,gain,delay});
export const SOUND_CUES=Object.freeze({
 hit:[tone(185,42,.17,.21),noise(3600,420,.13,.13),tone(670,260,.075,.055,'square',.022)],
 heavy:[tone(100,30,.43,.26,'sine'),noise(5200,370,.32,.17),tone(410,76,.21,.085,'square',.035)],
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

// Original FORJA motif. Each entry is a semitone offset from D2, or a rest.
const FOUNDRY_RIFF = Object.freeze([0, null, 0, 3, null, 0, null, -2, 0, null, 6, null, 0, 3, -5, null]);
const DRIVE_RIFF = Object.freeze([0, 0, null, 7, 0, 3, 0, null, -2, 0, null, 5, 3, 0, -5, null]);
const SURGE_RIFF = Object.freeze([0, 3, 0, 0, 6, 5, 0, -2, 0, 7, 6, 0, 3, 0, -5, -2]);
const ARRANGEMENTS = Object.freeze([
 { name: 'Ronda', tempo: 126, riff: FOUNDRY_RIFF, gain: .16, punch: 4 },
 { name: 'Presión', tempo: 148, riff: DRIVE_RIFF, gain: .19, punch: 3 },
 { name: 'Sobrecarga', tempo: 172, riff: SURGE_RIFF, gain: .23, punch: 2 },
]);

export function combatArrangement(previous, pressure) {
 if (previous === 2 && pressure >= .62) return 2;
 if (pressure >= .75) return 2;
 if (previous >= 1 && pressure >= .28) return 1;
 return pressure >= .41 ? 1 : 0;
}

const BENCH_RIFF = Object.freeze([0, null, null, null, 7, null, null, null, 3, null, null, null, 5, null, null, null]);
const MUSIC_PHASES = new Set(['countdown', 'active', 'between']);

function createFoundryScore(context, master, narrating) {
 const bus = context.createGain();
 const filter = context.createBiquadFilter();
 const duck = context.createGain();
 const transient = context.createGain();
 bus.gain.value = 0;
 filter.type = 'lowpass';
 filter.frequency.value = 480;
 duck.gain.value = narrating ? .30 : 1;
 bus.connect(transient).connect(duck).connect(master);
 const voices = ['sawtooth', 'square', 'sine'].map((type, index) => {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = [73.416, 110, 42][index];
  envelope.gain.value = 0;
  oscillator.connect(envelope).connect(index === 2 ? bus : filter);
  oscillator.start();
  return { o: oscillator, v: envelope };
 });
 filter.connect(bus);
 return { bus, filter, duck, transient, voices, step: 0, next: 0, layer: 0 };
}

function playScoreStep(score, at, length, scene, intensity, style) {
 const step = score.step++;
 const active = scene === 'active';
 const layer = ARRANGEMENTS[score.layer];
 const riff = style === 'training' && score.layer === 0 ? BENCH_RIFF : layer.riff;
 const pitch = active ? riff[step % riff.length] : step % 4 === 0 ? (scene === 'between' ? 3 : 0) : null;
 const [bass, fifth, kick] = score.voices;
 if (pitch !== null) {
  const root = 73.416 * 2 ** (pitch / 12);
  for (const [voice, frequency, peak, sustain] of [
   [bass, root, .64, .16],
   [fifth, root * 1.5, .21 + intensity * .18, .035],
  ]) {
   voice.o.frequency.setValueAtTime(frequency, at);
   voice.v.gain.setValueAtTime(.02, at);
   voice.v.gain.linearRampToValueAtTime(peak, at + .009);
   voice.v.gain.exponentialRampToValueAtTime(sustain, at + length * .83);
  }
 }
 if (active && step % layer.punch === 0) {
  kick.o.frequency.setValueAtTime(103, at);
  kick.o.frequency.exponentialRampToValueAtTime(39, at + .13);
  kick.v.gain.setValueAtTime(.001, at);
  kick.v.gain.linearRampToValueAtTime(.84, at + .006);
  kick.v.gain.exponentialRampToValueAtTime(.001, at + .16);
 }
}

export class AudioFX {
 constructor({contextFactory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),volume=.65,ambience=true,music=true,style='arena'}={}){this.createContext=contextFactory;this.ctx=null;this.master=null;this.noiseBuffer=null;this._enabled=true;this._volume=audioClamp(volume,0,1);this.ambience=!!ambience;this.music=!!music;this.score=null;this.scene='idle';this.paused=false;this.active=new Set();this.last=new Map();this.motor=null;this.closed=false;this.maxCues=8;this.narrating=false;this.style=style;}
 get enabled(){return this._enabled} set enabled(value){this._enabled=!!value;this.updateGain();}
 get volume(){return this._volume} set volume(value){this._volume=audioClamp(Number(value),0,1);this.updateGain();}
 updateGain(){if(this.master&&this.ctx){this.master.gain.setTargetAtTime(this.enabled&&!this.paused?this.volume:0,this.ctx.currentTime,.035);}}
 start(){if(!this.enabled||this.closed)return false;try{if(!this.ctx){this.ctx=this.createContext();const c=this.ctx;this.master=c.createGain();this.master.gain.value=this.paused?0:this.volume;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-15;limiter.knee.value=14;limiter.ratio.value=6;this.master.connect(limiter).connect(c.destination);this.noiseBuffer=c.createBuffer(1,Math.ceil(c.sampleRate*.5),c.sampleRate);let data=this.noiseBuffer.getChannelData(0),last=0;for(let i=0;i<data.length;i++){last=.16*(Math.random()*2-1)+.84*last;data[i]=last*2.5;}}if(this.ctx.state==='suspended')this.ctx.resume?.().catch(()=>{});this.updateGain();return true}catch{return false}}
 setPaused(value){this.paused=!!value;this.updateGain();if(this.paused){this.setNarrating(false);this.setDrive(0,0);this.setScene('idle',0);}}
 play(kind,{pan=0}={}){const parts=SOUND_CUES[kind];if(!parts||!this.enabled||this.paused||!this.ctx||this.closed||this.active.size>=this.maxCues)return false;const c=this.ctx,n=c.currentTime,previous=this.last.get(kind)??-Infinity;if(n-previous<.085)return false;this.last.set(kind,n);if(kind==='heavy')this.duckImpact(n);const bus=c.createGain();const panner=c.createStereoPanner?.();if(panner){panner.pan.value=audioClamp(pan,-.75,.75);bus.connect(panner).connect(this.master);}else bus.connect(this.master);const group={bus,panner,sources:[]};this.active.add(group);let remaining=parts.length;for(const p of parts){const at=n+p.delay,end=at+p.duration;const g=c.createGain();g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(p.gain,at+Math.min(.013,p.duration*.2));g.gain.exponentialRampToValueAtTime(.0001,end);g.connect(bus);let source,filter;if(p.kind==='noise'){source=c.createBufferSource();source.buffer=this.noiseBuffer;filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(p.from,at);filter.frequency.exponentialRampToValueAtTime(p.to,end);source.connect(filter).connect(g);}else{source=c.createOscillator();source.type=p.type;source.frequency.setValueAtTime(p.from,at);source.frequency.exponentialRampToValueAtTime(p.to,end);source.connect(g);}group.sources.push(source);source.onended=()=>{source.disconnect();filter?.disconnect();g.disconnect();if(--remaining===0){bus.disconnect();panner?.disconnect();this.active.delete(group);}};source.start(at);source.stop(end);}return true;}
 setDrive(speed,charge){if(!this.ctx||this.closed)return;const c=this.ctx,n=c.currentTime,enabled=this.ambience&&this.enabled&&!this.paused;const amount=enabled?audioClamp(speed,0,1):0;const energy=enabled?audioClamp(charge,0,1):0;if(!this.motor&&amount+energy>.015){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='triangle';o.frequency.value=65;g.gain.value=0;f.type='lowpass';f.frequency.value=220;o.connect(f).connect(g).connect(this.master);o.start();this.motor={o,g,f};}if(this.motor){this.motor.o.frequency.setTargetAtTime(63+amount*100+energy*35,n,.08);this.motor.f.frequency.setTargetAtTime(180+amount*270,n,.08);this.motor.g.gain.setTargetAtTime(amount*.032+energy*.012,n,.09);}}
 duckImpact(now) {
  const volume = this.score?.transient.gain;
  if (!volume) return;
  volume.cancelScheduledValues(now);
  volume.setTargetAtTime(.58, now, .012);
  volume.setTargetAtTime(1, now + .08, .08);
 }
 /** Duck only the musical layer while speech is actually playing. */
 setNarrating(value){this.narrating=!!value;if(this.score&&this.ctx&&!this.closed)this.score.duck.gain.setTargetAtTime(this.narrating?.30:1,this.ctx.currentTime,this.narrating?.055:.20);}
 /** Keep a short Web Audio queue. The render loop supplies phase and intensity. */
 get arrangement() { return this.scene === 'active' ? ARRANGEMENTS[this.score?.layer ?? 0].name : ''; }

 setScene(scene, intensity = 0, pressure = 0) {
  if (!this.ctx || this.closed) return;
  const now = this.ctx.currentTime;
  const audible = this.music && this.enabled && !this.paused && MUSIC_PHASES.has(scene);
  if (!this.score && audible) this.score = createFoundryScore(this.ctx, this.master, this.narrating);
  if (!this.score) return;

  const score = this.score;
  if (scene !== this.scene || score.next < now - .25) {
   for (const voice of score.voices) {
    voice.o.frequency.cancelScheduledValues(now);
    voice.v.gain.cancelScheduledValues(now);
    voice.v.gain.setTargetAtTime(0, now, .025);
   }
   score.step = 0;
   score.layer = 0;
   score.next = now + .015;
  }
  this.scene = scene;
  const motion = audioClamp(intensity, 0, 1);
  const volume = scene === 'active' ? ARRANGEMENTS[score.layer].gain + motion * .025 : .085;
  score.bus.gain.setTargetAtTime(audible ? volume : 0, now, .09);
  score.filter.frequency.setTargetAtTime(430 + motion * 940, now, .10);
  if (!audible) return;

  while (score.next < now + .23) {
   // Switch on a four-beat boundary to keep the drum and riff aligned.
   if (scene === 'active' && score.step % 8 === 0) {
    score.layer = combatArrangement(score.layer, pressure);
   }
   const tempo = this.style === 'training' && score.layer === 0 ? 110 : ARRANGEMENTS[score.layer].tempo;
   const stepLength = 30 / tempo;
   playScoreStep(score, score.next, stepLength, scene, motion, this.style);
   score.next += stepLength;
  }
 }
 dispose(){if(this.closed)return;this.closed=true;this.enabled=false;for(const group of this.active)for(const s of group.sources)try{s.stop()}catch{};if(this.motor)try{this.motor.o.stop()}catch{};if(this.score)for(const v of this.score.voices)try{v.o.stop()}catch{};this.ctx?.close?.().catch(()=>{});this.active.clear();this.motor=null;this.score=null;}
}
