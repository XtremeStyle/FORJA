// FORJA Audio API. Original procedural audio. No external assets or dependencies.

// FORJA 1.4: original scene-specific arrangements, in MIDI pitch and sixteenth-note units.
// Four stems are a stable API contract; "guitars" means the optional rhythm/lead layer.
const trackCatalog={
 'main-theme':{title:'Corazón de Hierro',bpm:128,tonic:40,character:'Rock cinematográfico · motivo, riffs y contraste',variant:0,progress:[40,40,48,45,40,40,43,45,40,40,48,45,40,43,45,47,48,43,45,47,40,48,43,47,40,40,47,40]},
 'contract':{title:'Pacto de Acero',bpm:96,tonic:40,character:'Dark phonk íntimo · 808, campana y suspense',variant:2,progress:[40,40,41,47,40,40,43,47,40,40,41,47,40,43,47,40]},
 'academy':{title:'Código de la Máquina',bpm:92,tonic:45,character:'Ambient electrónico · teclas suaves y arpegios',variant:4,progress:[45,41,48,43,45,41,48,43,45,41,48,43,41,43,45,45,41,43,48,45]},
 'workshop':{title:'Fábrica de Titanes',bpm:114,tonic:38,character:'Synthwave y electrofunk · groove limpio',variant:5,progress:[38,38,43,45,38,38,43,45,38,38,43,45,46,48,43,45,38,38,43,45,46,43,45,38]},
 'arena':{title:'Sobrecarga',bpm:168,tonic:38,character:'Drum & bass · breaks, bajo reese y hook',variant:1,progress:[38,38,38,38,38,38,41,36,38,38,43,36,38,38,41,36,34,36,38,38,38,38,41,36,38,38,43,36,34,36,38,38]},
 'critical':{title:'Núcleo en Ruptura',bpm:168,tonic:38,character:'Ostinato de tensión · fase crítica opcional',variant:6,progress:[38,38,34,36,38,38,36,38]},
 'boss':{title:'El Último Titán',bpm:110,tonic:37,character:'Épica orquestal híbrida · cuerdas, metales y 6/8',variant:7,progress:[37,37,45,47,37,37,45,47,42,45,40,44,37,45,47,44,37,37,45,47,42,45,44,37]},
 'victory':{title:'Renacer de la Forja',bpm:120,tonic:50,character:'Fanfarria luminosa · resolución en mayor',variant:3,progress:[50,43,47,45,50,43,45,50]},
 'defeat':{title:'Cenizas del Núcleo',bpm:80,tonic:47,character:'Elegía breve · piano y cuerdas, sin batería',variant:8,progress:[47,43,50,45,47,43,45,47]}
};
for(const t of Object.values(trackCatalog)){t.bars=t.progress.length;Object.freeze(t.progress);Object.freeze(t);}
const TRACKS=Object.freeze(trackCatalog);
const LAYERS=Object.freeze(['drums','bass','guitars','atmosphere']);
const SFX=Object.freeze({
 'light-impact':'Impacto ligero','robot-impact':'Golpe pesado','critical-impact':'Impacto crítico','armor-hit':'Blindaje golpeado','blocked':'Bloqueo','footstep':'Pisada de acero',
 'combo-impact':'Golpe de combo','uppercut':'Golpe ascendente','slam':'Golpe contra el suelo','shield-break':'Blindaje roto','ricochet':'Rebote metálico','landing':'Aterrizaje pesado','debris':'Fragmentos metálicos',
 'servo':'Servomotor','motor-start':'Motor arrancando','dash':'Impulso rápido','shutdown':'Apagado','door':'Compuerta industrial','motor-stop':'Motor frenando','hydraulics':'Actuador hidráulico','charge':'Carga de energía','energy-release':'Descarga de energía','repair':'Reparación','scanner':'Escáner','reactor-idle':'Reactor en reposo',
 'overheat':'Sobrecalentamiento','low-health':'Integridad crítica','round-start':'Inicio de ronda','countdown':'Cuenta regresiva','ui-select':'Selección UI','ui-confirm':'Confirmación UI','ui-error':'Error UI','victory-sting':'Victoria','defeat-sting':'Derrota','contract-stamp':'Sello del contrato','unlock':'Desbloqueo','menu-open':'Apertura de menú','menu-close':'Cierre de menú','tape-glitch':'Interferencia VHS','contract-whisper':'Presencia espectral','signal-loss':'Pérdida de señal','heartbeat':'Pulso de terror'
});
// Stable routing contract for the consuming game. Critical is not automatically a new track.
const SCENES=Object.freeze({
 menu:Object.freeze({track:'main-theme',loop:true,intensity:.68}),contract:Object.freeze({track:'contract',loop:true,intensity:.44}),academy:Object.freeze({track:'academy',loop:true,intensity:.28}),workshop:Object.freeze({track:'workshop',loop:true,intensity:.52}),arena:Object.freeze({track:'arena',loop:true,intensity:.35}),critical:Object.freeze({track:'critical',loop:true,intensity:.85}),boss:Object.freeze({track:'boss',loop:true,intensity:.65}),victory:Object.freeze({track:'victory',loop:false,intensity:.80}),defeat:Object.freeze({track:'defeat',loop:false,intensity:.40})
});
const RENDER_RATE=32000;
const MAX_SFX_VOICES=12;
function clamp01(v){if(!Number.isFinite(v))throw new TypeError('Expected a finite number');return Math.max(0,Math.min(1,v));}
function frequency(midi){return 440*2**((midi-69)/12);}
function loopSeconds(id){if(!Object.hasOwn(TRACKS,id))throw new RangeError('Unknown track: '+id);const t=TRACKS[id];return t.bars*240/t.bpm;}
function layerLevels(intensity,id='main-theme'){
 const i=clamp01(intensity);const v=TRACKS[id]?.variant;
 const profiles={0:[.50,.72,.46,.83],1:[.65,.68,.20,.64],2:[.78,.81,.64,.90],3:[.74,.72,.66,.95],4:[.25,.49,.60,.92],5:[.73,.78,.60,.68],6:[.48,.58,.24,.78],7:[.52,.65,.28,.87],8:[.05,.54,.65,.98]};
 const a=profiles[v]||profiles[0];return Object.fromEntries(LAYERS.map((k,j)=>[k,a[j]+(1-a[j])*i*(j===3?.25:.88)]));
}
function builder(id){const t=TRACKS[id],events=Object.fromEntries(LAYERS.map(k=>[k,[]]));const add=(l,s,d,ins,n,v,pan=0)=>{d=Math.min(d,t.bars*16-s);if(d>0&&v>0)events[l].push({step:s,duration:d,instrument:ins,note:n,velocity:v,pan});};return {t,events,add};}
function chord(add,p,notes,inst,vel,d=15.9,layer='atmosphere'){notes.forEach((n,j)=>add(layer,p,d,inst,n,vel,[-.56,.2,.52,-.2][j%4]));}
function line(add,p,notes,inst,vel,layer='atmosphere'){for(const [s,n,d,v=1] of notes)add(layer,p+s,d,inst,n,vel*v,s%4===0?-.1:.12);}
function kit(add,p,kicks,snares,hats,{kick='rockkick',snare='rocksnare',hat='shaker',kv=.82,sv=.67,hv=.23,swing=0}={}){
 for(const [s,v] of kicks.map(x=>Array.isArray(x)?x:[x,x%4===0?1:.77]))add('drums',p+s,2.9,kick,0,kv*v);
 for(const [s,v] of snares.map(x=>Array.isArray(x)?x:[x,1]))add('drums',p+s,3.3,snare,0,sv*v,-.04);
 for(const s of hats)add('drums',p+s+(s%4===2?swing:0),1.5,hat,0,hv*(s%4===0?1:.59),s%4===0?-.38:.33);
}
const E={40:[52,55,59],48:[55,60,64],43:[55,59,62],45:[57,60,64],47:[54,59,63]};
const four=[0,4,8,12],eight=[0,2,4,6,8,10,12,14];
// A four-phrase signature: rising minor third, held fifth, descending answer.
const ironMotif=[[[0,64,5],[6,67,3],[10,71,5]],[[0,72,5],[6,71,2],[9,67,6]],[[0,67,5],[6,69,3],[10,64,5]],[[0,66,5],[7,63,3],[11,59,4]]];
function riff(add,p,r,pattern,v){for(const [s,d] of pattern){const a=v*(s%4===0?1:.78);add('bass',p+s,d,'pickbass',r-12,a);for(const [ins,pan] of [['guitarL',-.9],['guitarR',.9]]){add('guitars',p+s,d,ins,r,a,pan);if(d>=2.6)add('guitars',p+s,d,ins,r+7,a*.40,pan*.8);}}}
function main(){const {t,events,add}=builder('main-theme');
 const patterns=[[[0,3.4],[4,1.35],[6,1.4],[8,3.6],[13,2.5]],[[0,2],[3,2.5],[7,1],[8,2],[11,1.2],[13,2.7]],[[0,5.4],[6,1.4],[8,5.4],[14,1.3]],[[0,2.2],[3,1.8],[6,1.1],[8,2.5],[11,1.2],[13,2.8]]];
 for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=E[r],intro=b<4,breakdown=b>=16&&b<20,full=b>=20;
   if(intro||breakdown){chord(add,p,h,'cinemaStrings',.24);add('bass',p,15.8,'warmbass',r-12,.46);const mel=intro?[[0,h[0]+12,7],[9,h[2]+12,6]]:[[0,h[2]+12,5],[7,h[1]+12,3],[12,h[0]+12,3]];line(add,p,mel,'feltpiano',intro?.51:.47,'guitars');if(b===3||b===19){add('drums',p+8,7.7,'swell',0,.29);add('drums',p+12,3,'cinematicKick',0,.62);}else if(b>0)add('drums',p,3.5,'cinematicKick',0,.22);continue;}
   const pattern=full&&b%4===0?patterns[2]:patterns[b%4];riff(add,p,r,pattern,full?.88:.76);kit(add,p,pattern.map(x=>x[0]),b%4===3?[4,10,12]:[4,12],eight,{hv:.20,kv:.93,sv:.85});
   if(b===4||b===12||b===20)add('drums',p,11,'swell',0,.36);if(b%4===3){add('drums',p+14,2,'tom',43,.53,.4);}
   if(full){const phrases={40:ironMotif[0],48:ironMotif[1],43:[[0,67,5],[6,71,3],[10,74,5]],45:ironMotif[2],47:ironMotif[3]};chord(add,p,h,'cinemaStrings',.18);line(add,p,b===27?[[0,64,15]]:phrases[r],'anthemLead',.62);}
   else if(b>=8){chord(add,p,[h[0],h[2]],'cinemaStrings',.15);if(b%4===2)line(add,p,[[0,h[2]+12,6],[8,h[0]+12,5]],'anthemLead',.36);}
 }return events;}
// Sparse, deliberate phonk: no guitars, no perpetual noise; the bell is pitched.
function contract(){const {t,events,add}=builder('contract');const H={...E,41:[53,57,60]};const phrase={40:[[0,64,4],[7,67,2],[10,59,4]],41:[[0,65,4],[7,69,2],[10,60,4]],43:[[0,67,4],[7,71,2],[10,62,4]],47:[[0,66,4],[7,63,2],[10,59,4]]};
 for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=H[r],quiet=b<2||b===8||b===9;
   chord(add,p,[h[0],h[2]],'shadowpad',quiet?.27:.19);line(add,p,phrase[r],quiet?'feltpiano':'nightbell',quiet?.47:.66);if(b%4===1)line(add,p,[[14,h[0]+12,1.8]],'nightbell',.27);if(b===0||b===8)add('atmosphere',p,15.5,'tape',0,.065);
   const hits=quiet?[[0,12.5]]:b%2?[[0,5.2],[7,2.7],[11,3.8]]:[[0,6.5],[8,2.8],[12,3.1]];for(const [s,d] of hits)add('bass',p+s,d,'sub808',r-12,quiet?.43:.72);
   if(!quiet){kit(add,p,b%2?[0,7,11]:[0,8,12],[8],eight,{kick:'phonkKick',snare:'lofiClap',hat:'shaker',kv:.78,sv:.58,hv:.18,swing:.13});if(b%4===3)add('drums',p+15,1,'shaker',0,.22,.3);}
   else if(b===1||b===9)add('drums',p+8,2.5,'phonkKick',0,.26);
   if(b>=4&&b<8||b>=12){line(add,p,[[2,h[1],2.6],[11,h[2],2.5]],'noirkeys',.22,'guitars');}else add('guitars',p,15.7,'shadowpad',h[0]-12,.10);
 }return events;}
// All keys and arpeggios are voiced from the active chord. No untuned pads.
const A={45:[57,60,64,67],41:[53,57,60,64],48:[55,60,64,71],43:[55,59,62,69]};
function academy(){const {t,events,add}=builder('academy');for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=A[r],intro=b<4,interlude=b>=12&&b<16;
 chord(add,p,h,'airpad',.19);const pattern=b%2?[[0,h[1]+12,4],[5,h[2]+12,3],[11,h[0]+12,4]]:[[0,h[0]+12,5],[7,h[2]+12,3],[12,h[3]+12,3]];
 line(add,p,pattern,'glasskeys',.49);line(add,p,[[1,h[0],4],[8,h[2],5]],'noirkeys',.27,'guitars');add('bass',p,15.7,'warmbass',r-12,.32);
 if(!intro&&!interlude){kit(add,p,[0,10],[[12,.57]],[2,6,10,14],{kick:'softKick',snare:'rim',hat:'shaker',kv:.43,sv:.35,hv:.11,swing:.11});if(b%4===3)line(add,p,[[10,h[3],4]],'softlead',.21,'guitars');}else if(b===3||b===15)add('drums',p+12,3,'softKick',0,.21);
 if(b===19)line(add,p,[[0,69,14]],'glasskeys',.40);
 }return events;}
// A lighter, syncopated workshop groove. Electric bass, analog stabs and lead.
const W={38:[53,57,60],43:[55,58,62],45:[55,61,64],46:[53,57,62],48:[55,60,64]};
function workshop(){const {t,events,add}=builder('workshop');for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=W[r],drop=b>=12&&b<16;
 const bp=b%2?[[0,0,2.6],[4,7,1.5],[7,0,1.4],[10,12,2],[13,7,2.5]]:[[0,0,3.4],[5,0,1.7],[8,7,2.4],[12,12,1.9],[15,0,.85]];for(const [s,o,d] of bp)add('bass',p+s,d,'funkbass',r-12+o,drop?.48:.76);
 if(!drop)kit(add,p,[0,6,8,11],[4,12],eight,{kick:'softKick',snare:'rim',hat:'shaker',kv:.77,sv:.64,hv:.21,swing:.19});else kit(add,p,[0,8],[12],[2,10],{kick:'softKick',snare:'rim',kv:.48,sv:.38,hv:.14});
 for(const s of drop?[2,10]:[2,6,10,14])chord(add,p+s,h,'polyStab',.25,1.55,'guitars');chord(add,p,[h[0],h[2]],'airpad',.10);
 if(b>=4&&b<12||b>=16){const melody=b%4===0?[[0,h[0]+12,2.6],[4,h[1]+12,2],[7,h[2]+12,3],[12,h[1]+12,2]]:b%4===1?[[2,h[2]+12,4],[9,h[1]+12,2],[13,h[0]+12,2]]:b%4===2?[[0,h[0]+12,5],[8,h[2]+12,2.5]]:[[2,h[1]+12,3],[7,h[0]+12,3],[12,h[2]+12,3]];line(add,p,melody,'analogLead',.43);}
 }return events;}
// DnB: no constant metallic percussion. Same tempo/key as the optional critical phase.
const D={38:[50,53,57],41:[53,57,60],43:[55,58,62],36:[48,52,55],34:[50,53,58]};
function arena(){const {t,events,add}=builder('arena');for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=D[r],breakdown=b>=16&&b<20,build=b<4,full=b>=20;
 const beat=b%4===3?[0,3,7,10,14]:b%2?[0,6,10,15]:[0,3,8,10];kit(add,p,breakdown?[0,10]:beat,breakdown?[12]:[[4,1],[12,.92],...(b%4===3?[[15,.32]]:[])],breakdown?four:eight,{kick:'breakKick',snare:'breakSnare',hat:'shaker',kv:breakdown?.45:.94,sv:breakdown?.38:.88,hv:.22,swing:.06});
 if(b%8===7&&!breakdown){add('drums',p+13,1.4,'breakSnare',0,.32);add('drums',p+14,1.6,'breakSnare',0,.43);}
 const bassline=breakdown?[[0,0,7],[8,0,7]]:b%2?[[0,0,3.4],[4,0,1.1],[7,7,1.8],[10,0,3.5],[14,0,1.4]]:[[0,0,3.6],[5,0,2],[8,0,3],[12,12,1.4],[14,0,1.3]];
 for(const [s,o,d] of bassline){add('bass',p+s,d,'sub808',r-12+o,breakdown?.48:.72);add('guitars',p+s,d,'reese',r+o,breakdown?.12:full?.72:build?.27:.54,s%4===0?-.22:.22);}
 chord(add,p,[h[0],h[2]],'airpad',breakdown?.24:.12);if(!build&&!breakdown){const hook=b%4===0?[[0,h[0]+12,2.6],[4,h[1]+12,2],[8,h[2]+12,4],[14,h[1]+12,1.6]]:b%4===1?[[0,h[2]+12,3],[6,h[1]+12,2],[10,h[0]+12,4]]:b%4===2?[[0,h[0]+12,4],[8,h[2]+12,3],[13,h[1]+12,2]]:[[0,h[1]+12,4],[8,h[0]+12,5]];line(add,p,hook,'pulseLead',full?.52:.40);}
 else if(breakdown)line(add,p,[[0,h[2]+12,7],[9,h[0]+12,5]],'glasskeys',.34);
 }return events;}
function critical(){const {t,events,add}=builder('critical');for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=D[r];add('bass',p,15.8,'warmbass',r-12,.46);kit(add,p,b%2?[0,6,10]:[0,8],b>=4?[4,12]:[],[2,6,10,14],{kick:'breakKick',snare:'breakSnare',kv:.64,sv:.45,hv:.11});chord(add,p,[h[0],h[2]],'shadowpad',.20);for(const s of b>=4?[0,3,6,8,11,14]:[0,6,10])add('guitars',p+s,1.5,'pulseLead',h[0]+12,.31,s%2?.24:-.24);if(b===3||b===7)line(add,p,[[0,h[1]+12,6],[8,h[0]+12,6]],'cinemaStrings',.24);}return events;}
// Orchestral arc in compound meter (12 eighth-triplet subdivisions over each bar).
const B={37:[49,52,56],45:[49,52,57],47:[51,54,59],42:[54,57,61],40:[52,56,59],44:[56,60,63]};
function boss(){const {t,events,add}=builder('boss');for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=B[r],opening=b<4,bridge=b>=12&&b<16,climax=b>=16;
 chord(add,p,h,'cinemaStrings',opening?.24:.31);chord(add,p,h.map(n=>n+12),'vocalpad',climax?.24:.11);
 add('bass',p,7.7,'orchestralLow',r-12,.62);add('bass',p+8,7.7,'orchestralLow',r-5,.52);
 if(opening||bridge){add('drums',p,7,'cinematicKick',0,.43);if(b%2)add('drums',p+8,5,'tom',40,.38,-.4);line(add,p,[[0,h[0]+12,7],[8,h[2]+12,7]],'feltpiano',.40,'guitars');}
 else{for(let j=0;j<6;j++){const s=j*8/3;add('guitars',p+s,2.42,'bowOstinato',h[[0,1,2,0,2,1][j]],climax?.68:.49,j%2?.34:-.34);}
 for(const s of [0,8])add('drums',p+s,5.5,'cinematicKick',0,climax?.93:.76);for(const s of b%2?[2.667,5.333,10.667,13.333]:[5.333,13.333])add('drums',p+s,2.5,'tom',43,.56,s<8?-.38:.38);}
 if(b===4||b===16)add('drums',p,13,'swell',0,.44);if(b>=4&&!bridge){const theme=b%2?[[0,h[2]+12,5],[5.333,h[1]+12,4.8],[10.667,h[0]+12,4.7]]:[[0,h[0]+12,7.7],[8,h[2]+12,7.4]];line(add,p,theme,'orchestralHorn',climax?.68:.48);}
 }return events;}
// Short narrative cues. They are not intended to loop on the results screen.
function victory(){const {t,events,add}=builder('victory');const H={50:[54,57,62],43:[55,59,62],47:[54,59,62],45:[52,57,61]};const m=[[[0,74,3],[4,78,3],[8,81,7]],[[0,79,4],[5,74,3],[9,71,6]],[[0,71,4],[5,74,3],[10,78,5]],[[0,76,5],[8,73,3],[12,69,3]],[[0,74,3],[4,78,3],[8,81,7]],[[0,83,5],[7,79,3],[12,74,3]],[[0,76,5],[7,73,4],[12,69,3]],[[0,74,15.6]]];
 for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=H[r];chord(add,p,h,'cinemaStrings',.27);line(add,p,m[b],'orchestralHorn',.60);add('bass',p,15.7,'orchestralLow',r-12,.50);for(const s of b===7?[0]:[0,4,8,12])add('guitars',p+s,b===7?15:3.6,'feltpiano',h[(s/4)%3]+12,.31,s%8?.2:-.2);if(b<7)kit(add,p,[0,8],[4,12],[],{kick:'cinematicKick',snare:'rocksnare',kv:.48,sv:.37});else add('drums',p,10,'swell',0,.35);}
 return events;}
function defeat(){const {t,events,add}=builder('defeat');const H={47:[54,59,62],43:[55,59,62],50:[54,57,62],45:[52,57,61]};const m=[[[0,66,6],[8,62,4],[13,59,2.7]],[[0,67,6],[8,62,5]],[[0,66,6],[8,69,4],[13,66,2.7]],[[0,64,6],[8,61,5]],[[0,66,6],[8,62,4],[13,59,2.7]],[[0,67,7],[9,62,5]],[[0,64,6],[8,61,5]],[[0,62,5],[7,59,8.6]]];
 for(let b=0;b<t.bars;b++){const p=b*16,r=t.progress[b],h=H[r];chord(add,p,[h[0],h[1]],'cinemaStrings',.12);line(add,p,m[b],'feltpiano',.60);line(add,p,[[0,h[0]-12,7],[8,h[1]-12,7]],'feltpiano',.30,'guitars');add('bass',p,15.4,'orchestralLow',r-12,.19);}
 // A single nearly inaudible room swell, not a rhythmic drum pattern.
 add('drums',0,12,'swell',0,.065);return events;}
const composers={'main-theme':main,contract,academy,workshop,arena,critical,boss,victory,defeat};
function compose(id){if(!Object.hasOwn(TRACKS,id))throw new RangeError('Unknown track: '+id);return composers[id]();}


const TAU=2*Math.PI;
function seededRandom(seed=1){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function seedFor(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function createWave(rate,duration,seed,fn){const n=Math.max(1,Math.round(rate*duration)),a=new Float32Array(n),rnd=seededRandom(seedFor(seed));for(let i=0;i<n;i++)a[i]=fn(i/rate,i,n,rnd);return a;}
function edge(t,d,a=.004,r=.035){return Math.max(0,Math.min(1,t/a,(d-t)/r));}
function lpAlpha(hz,rate){return 1-Math.exp(-TAU*hz/rate);}
function makeInstrument(name,note,duration,rate=32000){
  const d=Math.max(.035,duration),f=frequency(note),seed=`${name}:${note}:${d.toFixed(4)}:${rate}`;
  let low=0,body=0,high=0,phase=0,prev=0;
  // 1.4 original instrument bank. Stable fundamental; evolving harmonic spectra,
  // attacks and releases differentiated by musical role. No external samples.
  if(['feltpiano','glasskeys','noirkeys','airpad','shadowpad','cinemaStrings','vocalpad','bowOstinato','orchestralLow','orchestralHorn','anthemLead','analogLead','pulseLead','polyStab','reese','pickbass','warmbass','nightbell'].includes(name)){
    // Pitch stability: harmonic partials are exact integer multiples. Stereo is
    // created by the renderer; slight modulation is of amplitude or phase only.
    const hs=Math.min(18,Math.floor(rate*.43/f));
    const attackNoise=seededRandom(seedFor(seed+':hammer'));
    return createWave(rate,d,seed,(t,i,n,rnd)=>{
      const p=TAU*f*t, vib=.025*Math.sin(TAU*4.7*t), breath=.93+.07*Math.sin(TAU*.7*t);let x=0,a=.006,r=.07,env=1;
      if(name==='feltpiano'||name==='glasskeys'||name==='noirkeys'||name==='nightbell'){
        // Modal struck resonator with a softer hammer and progressively shorter upper-partial decay.
        const felt=name==='feltpiano',bell=name==='nightbell',glass=name==='glasskeys';
        const weights=felt?[.65,.29,.18,.075,.065,.036,.022,.013]:bell?[.68,.16,.21,.033,.085]:glass?[.65,.19,.09,.075,.047]:[.72,.20,.08,.045,.02];
        const decay=bell?2.5:felt?1.35:glass?1.7:2.0;
        for(let h=1;h<=Math.min(hs,weights.length);h++)x+=weights[h-1]*Math.sin(p*h+(bell?.13:felt?.07:0)*h)*Math.exp(-t*(decay+.37*(h-1)**1.35));
        x+=(attackNoise()*2-1)*(.024*Math.exp(-t*110));a=bell?.004:.007;r=bell?.13:.17;
      }else if(['airpad','shadowpad','cinemaStrings','vocalpad','bowOstinato','orchestralLow','orchestralHorn'].includes(name)){
        const bow=name==='bowOstinato',strings=name==='cinemaStrings'||bow,lowInstrument=name==='orchestralLow',horn=name==='orchestralHorn',voice=name==='vocalpad',shadow=name==='shadowpad';
        if(strings){for(let h=1;h<=Math.min(12,hs);h++)x+=Math.sin(p*h+vib*h*.12)/(h**(bow?1.28:1.65));x*=.44;}
        else if(horn){for(let h=1;h<=Math.min(8,hs);h++)x+=Math.sin(p*h+vib)*Math.exp(-.45*(h-1))/(h**.45);x*=.49;}
        else if(voice){for(let h=1;h<=Math.min(12,hs);h++){const hz=f*h,form=.16+.40*Math.exp(-(((hz-620)/320)**2))+.15*Math.exp(-(((hz-1400)/420)**2));x+=form*Math.sin(p*h+vib)/(h**.68);}x*=.74;}
        else if(lowInstrument)x=.69*Math.sin(p)+.20*Math.sin(2*p)+.08*Math.sin(3*p);
        else x=.66*Math.sin(p)+.17*Math.sin(2*p)+.08*Math.sin(3*p)+(!shadow?.04*Math.sin(4*p):0);
        a=bow?.035:horn?.10:lowInstrument?.07:shadow?.29:.24;r=bow?.075:horn?.18:lowInstrument?.13:.29;env=breath;
        if(bow){x+=.025*(rnd()*2-1)*Math.exp(-t*45);env=.78+.22*Math.exp(-t*3);}
        // Gentle movement instead of arbitrary oscillator detuning.
        if(!bow&&!lowInstrument)x*=.92+.08*Math.sin(TAU*.38*t);
      }else if(['anthemLead','analogLead','pulseLead','polyStab','reese'].includes(name)){
        const reese=name==='reese',stab=name==='polyStab',pulse=name==='pulseLead',anthem=name==='anthemLead';
        const roll=stab?1.2:reese?.85:pulse?1.5:1.7,limit=Math.min(hs,reese?14:9);
        for(let h=1;h<=limit;h++){const k=pulse&&h%2===0?.22:1;const dynamic=Math.exp(-h*(stab?.07+.30*t:reese?.065:.10));x+=k*Math.sin(p*h+(anthem?vib*h:0))*dynamic/h**roll;}
        x*=reese?.63:.72;a=stab?.006:reese?.012:anthem?.045:.02;r=stab?.075:reese?.065:anthem?.13:.09;
        if(reese){env=(.77+.23*Math.sin(TAU*2.4*t)**2);const filtered=x;low+=lpAlpha(200+580*Math.exp(-t*2.7),rate)*(filtered-low);x=.52*filtered+.48*low;}
        if(stab)env=Math.exp(-t*3.7);
        if(anthem)env=breath;
      }else {const pick=name==='pickbass';x=.77*Math.sin(p)+.21*Math.sin(2*p)+.11*Math.sin(3*p)*Math.exp(-t*3)+.04*Math.sin(4*p);if(pick)x+=.075*(rnd()*2-1)*Math.exp(-t*85);env=pick?Math.exp(-t*.72):.95;a=.009;r=.09;}
      return .79*Math.tanh(x*(name==='reese'?1.7:1.15))*env*edge(t,d,Math.min(a,d*.3),Math.min(r,d*.30));
    });
  }
  if(['rockkick','softKick','phonkKick','breakKick','cinematicKick','rocksnare','breakSnare','lofiClap','rim','shaker','swell'].includes(name)){
    const kick=name.toLowerCase().includes('kick');
    return createWave(rate,d,seed,(t,i,n,rnd)=>{
      const noise=rnd()*2-1;let x;
      if(kick){const deep=name==='cinematicKick',soft=name==='softKick',phonk=name==='phonkKick',br=name==='breakKick';const hz=deep?43:phonk?51:br?57:soft?57:53;
        phase+=TAU*(hz+(deep?65:br?103:soft?52:99)*Math.exp(-t*(deep?23:42)))/rate;low+=.15*(noise-low);const body=Math.sin(phase)*Math.exp(-t*(deep?5.9:phonk?9:br?13:10.6));const click=(noise-low)*Math.exp(-t*95)*(soft?.05:br?.20:.12);x=.89*body+click+.14*Math.sin(2*phase)*Math.exp(-t*25);
      }else if(name==='shaker'){low+=.32*(noise-low);x=(noise-low)*Math.exp(-t*31)*(.85+.15*Math.sin(TAU*92*t));x*=.65;
      }else if(name==='swell'){low+=.075*(noise-low);high+=.29*(noise-high);x=(high-low)*.55*Math.sin(Math.PI*Math.min(1,t/d))**1.4;
      }else if(name==='rim'){low+=.23*(noise-low);x=(.46*(noise-low)*Math.exp(-t*85)+.48*Math.sin(TAU*640*t)*Math.exp(-t*51)+.22*Math.sin(TAU*385*t)*Math.exp(-t*38));
      }else if(name==='lofiClap'){low+=.085*(noise-low);high+=.27*(noise-high);const flutter=[0,.011,.024].reduce((s,v)=>s+(t>=v?Math.exp(-(t-v)*75):0),0);x=.49*(high-low)*flutter+.19*(noise-low)*Math.exp(-t*19);}
      else {const br=name==='breakSnare';low+=.055*(noise-low);high+=.36*(noise-high);const band=(high-low)*.75+(noise-high)*.22;const shell=.40*Math.sin(TAU*(br?198:178)*t)*Math.exp(-t*24)+.18*Math.sin(TAU*(br?362:313)*t)*Math.exp(-t*37);x=.87*band*Math.exp(-t*(br?16:12))+shell;}
      return .84*Math.tanh(x*(kick?1.6:1.28))*edge(t,d,.001,Math.min(.045,d*.22));
    });
  }
  if(name==='guitarL'||name==='guitarR'){
    // Independent pick positions and detuning, plucked string spectrum, amp drive,
    // cabinet rolloff and midrange resonance. No recorded guitar assets.
    const left=name==='guitarL',hz=f*(left?.999:1.001),harm=Array.from({length:Math.min(36,Math.floor(rate*.38/hz))},(_,j)=>j+1);
    const r=seededRandom(seedFor(seed)),ph=harm.map(h=>.12*(r()-.5)*h),pick=harm.map(h=>Math.sin(Math.PI*h*(left?.17:.21))/Math.pow(h,.83));
    const palm=d<.39, damp=palm?8.5:1.6, aCab=lpAlpha(3200,rate),aCut=lpAlpha(78,rate),aBody=lpAlpha(780,rate),aPresence=lpAlpha(1800,rate);let mid=0;
    return createWave(rate,d,seed,(t,i,n,rnd)=>{
      const bend=1+.0008*Math.exp(-t*20);phase+=TAU*hz*bend/rate;
      let x=0;for(let j=0;j<harm.length;j++){const h=harm[j];x+=pick[j]*Math.sin(phase*h*(1)+ph[j])*Math.exp(-t*h*(palm?.58:.18));}
      x=x*Math.exp(-t*damp)+(rnd()*2-1)*.075*Math.exp(-t*120);
      const drive=Math.tanh(x*4.8),cut=(low+=aCut*(drive-low));
      const cab=high+=aCab*((drive-cut)-high);body+=aBody*(cab-body);mid+=aPresence*(cab-mid);
      return (.48*cab+.39*body+.18*(mid-body))*edge(t,d,.002,.025)*.91;
    });
  }
  // Tonally stable new instruments: pitch is never randomly shifted.
  if(['epiano','warmpad','strings','softlead','darkbell','cleanbass','funkbass','organ','alarmtone'].includes(name)){
    return createWave(rate,d,seed,(t,i,n,rnd)=>{const p=TAU*f*t;let x=0,attack=.006,release=.045,env=1;
      if(name==='epiano'){x=.64*Math.sin(p+.75*Math.exp(-t*8)*Math.sin(2*p))+.21*Math.sin(2*p)*Math.exp(-t*3)+.055*Math.sin(4*p)*Math.exp(-t*12);env=Math.exp(-t*1.6);release=.12;}
      else if(name==='warmpad'){x=.62*Math.sin(p)+.15*Math.sin(2*p)+.06*Math.sin(3*p);attack=.20;release=.23;env=.91+.09*Math.sin(TAU*.37*t);}
      else if(name==='strings'){for(let h=1;h<=Math.min(12,Math.floor(rate*.40/f));h++)x+=Math.sin(p*h+.06*Math.sin(TAU*4.2*t))/(h**1.4);x*=.47;attack=.13;release=.18;}
      else if(name==='softlead'){x=.74*Math.sin(p+.06*Math.sin(TAU*4.1*t))+.18*Math.sin(2*p)+.07*Math.sin(3*p);attack=.035;release=.11;}
      else if(name==='darkbell'){x=.65*Math.sin(p+.6*Math.exp(-t*9)*Math.sin(2*p))+.18*Math.sin(3*p)*Math.exp(-t*8)+.08*Math.sin(5*p)*Math.exp(-t*18);env=Math.exp(-t*4.2);release=.06;}
      else if(name==='cleanbass'){x=.78*Math.sin(p)+.19*Math.sin(2*p)+.08*Math.sin(3*p);attack=.009;release=.09;}
      else if(name==='funkbass'){x=.70*Math.sin(p)+.30*Math.sin(2*p)*Math.exp(-t*2)+.17*Math.sin(3*p)*Math.exp(-t*8)+.09*Math.sin(5*p)*Math.exp(-t*12);env=Math.exp(-t*2.2);}
      else if(name==='organ'){x=.58*Math.sin(p)+.20*Math.sin(2*p)+.12*Math.sin(3*p)+.06*Math.sin(4*p);attack=.012;release=.06;}
      else {x=.72*Math.sin(p)+.16*Math.sin(2*p);attack=.025;release=.045;}
      return .76*Math.tanh(x*1.2)*env*edge(t,d,Math.min(attack,d*.25),Math.min(release,d*.32));
    });
  }
  // Scene-specific timbres: resonant glass, struck alloy, unstable analog pad and alarm.
  if(name==='glass'||name==='metalpluck'||name==='pulse'||name==='glasspad'||name==='tension'){
    const dec=name==='glass'?3.3:name==='metalpluck'?5.4:0, cut=lpAlpha(name==='metalpluck'?2800:4500,rate);
    return createWave(rate,d,seed,(t,i,n,rnd)=>{const p=TAU*f*t,noise=rnd()*2-1;let x;
      if(name==='glass')x=(.63*Math.sin(p)+.24*Math.sin(p*2.006)*Math.exp(-t*2)+.16*Math.sin(p*3.012)*Math.exp(-t*5)+.07*Math.sin(p*5.43)*Math.exp(-t*8))*Math.exp(-t*dec);
      else if(name==='metalpluck')x=(.51*Math.sin(p+.32*Math.sin(p*1.98)*Math.exp(-t*8))+.21*Math.sin(p*3)*Math.exp(-t*7)+.13*Math.sin(p*4)*Math.exp(-t*12)+.10*noise*Math.exp(-t*55))*Math.exp(-t*dec);
      else if(name==='pulse'){const w=.14*Math.sin(TAU*7.3*t);x=(.61*Math.sin(p+w)+.23*Math.sin(p*2.01)+.12*Math.sin(p*3))* (.62+.38*Math.sin(TAU*6*t)**2);}
      else if(name==='glasspad')x=(.43*Math.sin(p+.09*Math.sin(TAU*.43*t))+.23*Math.sin(p*1.003)+.17*Math.sin(p*2.005)+.09*Math.sin(p*3.007))*(.78+.22*Math.sin(TAU*.34*t));
      else x=(.35*Math.sin(p+.23*Math.sin(TAU*.8*t))+.25*Math.sin(p*1.012)+.14*Math.sin(p*1.497)+.14*Math.sin(p*2.02)+.07*noise)*(.75+.25*Math.sin(TAU*1.7*t));
      low+=cut*(x-low);return .8*Math.tanh(low*1.6)*edge(t,d,dec?.004:name==='pulse'?.012:.17,dec?.045:.12);
    });
  }
  if(name==='sub808')return createWave(rate,d,seed,(t)=>{phase+=TAU*f*(1+.035*Math.exp(-t*65))/rate;const x=Math.sin(phase)+.23*Math.sin(2*phase)+.19*Math.sin(3*phase);return .85*Math.tanh(x*2.3)*Math.exp(-t*.72)*edge(t,d,.003,.045);});
  if(name==='cowbell')return createWave(rate,d,seed,(t)=>{const p=TAU*f*t+.10*Math.sin(TAU*4.3*t),x=Math.sin(p)+.46*Math.sin(p*1.497)+.25*Math.sin(p*2.117)*Math.exp(-t*16)+.12*Math.sin(p*3.026);return .63*Math.tanh(x*2.7)*Math.exp(-t*5.7)*edge(t,d,.002,.065);});
  if(name==='clap')return createWave(rate,d,seed,(t,i,n,rnd)=>{const x=rnd()*2-1;low+=.19*(x-low);const env=Math.exp(-t*15)*(.58+.42*Math.sin(TAU*48*t)**2);return .76*Math.tanh((x-low)*env*2.5+.22*Math.sin(TAU*176*t)*Math.exp(-t*22))*edge(t,d,.001,.047);});
  if(name==='tape'||name==='specter'||name==='reverse')return createWave(rate,d,seed,(t,i,n,rnd)=>{const noise=rnd()*2-1;low+=.018*(noise-low);high+=.28*(noise-high);const warp=.17*Math.sin(TAU*.69*t)+.07*Math.sin(TAU*6.7*t),p=TAU*f*t+warp;let x;if(name==='tape')x=.40*(high-low)+.16*noise+(rnd()>.9985?.30*noise:0);else if(name==='reverse')x=(.30*Math.sin(p)+.16*Math.sin(p*2)+.24*(high-low))*Math.pow(t/d,2.7);else{x=.31*Math.sin(p)+.14*Math.sin(p*1.009)+.18*Math.sin(p*2+.2*Math.sin(TAU*3*t))+.09*Math.sin(p*3.021)+.10*(high-low);x*=.58+.42*Math.sin(TAU*.41*t)**2;}return .86*Math.tanh(x*1.6)*edge(t,d,name==='reverse'?.10:.12,.065);});
  if(name==='bass')return createWave(rate,d,seed,(t)=>{let x=Math.sin(TAU*f*t)+.47*Math.sin(TAU*f*2*t)+.23*Math.sin(TAU*f*3*t)+.08*Math.sin(TAU*f*5*t);return .72*Math.tanh(x*2.0)*Math.exp(-t*.78)*edge(t,d,.005,.032);});
  if(name==='pad'||name==='choir'||name==='brass')return createWave(rate,d,seed,(t)=>{
    const p=TAU*f*t, wob=.045*Math.sin(TAU*4.8*t);let x;
    if(name==='choir')x=.36*Math.sin(p+wob)+.19*Math.sin(p*1.004)+.19*Math.sin(p*2)+.11*Math.sin(p*3)+.075*Math.sin(p*5)+.04*Math.sin(p*8);
    else if(name==='brass')x=.65*Math.sin(p)+.28*Math.sin(p*2)+.16*Math.sin(p*3)+.12*Math.sin(p*4)+.065*Math.sin(p*6);
    else x=.42*Math.sin(p)+.16*Math.sin(p*.997)+.17*Math.sin(p*1.004)+.15*Math.sin(p*2)+.08*Math.sin(p*3)+.045*Math.sin(p*5);
    return .65*Math.tanh(x*1.25)*(.86+.14*Math.sin(TAU*.67*t))*edge(t,d,name==='brass'?.065:.19,.20);
  });
  if(name==='lead'||name==='pluck')return createWave(rate,d,seed,(t)=>{const p=TAU*f*t+.12*Math.sin(TAU*5.1*t);const x=Math.sin(p)+.29*Math.sin(p*2)+.17*Math.sin(p*3)+.08*Math.sin(p*4);return .56*Math.tanh(x*1.55)*edge(t,d,name==='pluck'?.004:.026,.075)*(name==='pluck'?Math.exp(-t*5.8):.83+.17*Math.sin(TAU*3.2*t));});
  if(name==='kick')return createWave(rate,d,seed,(t,i,n,rnd)=>{phase+=TAU*(49+114*Math.exp(-t*44))/rate;const x=rnd()*2-1;low+=.18*(x-low);return .91*Math.tanh((Math.sin(phase)*Math.exp(-t*10.5)+.17*(x-low)*Math.exp(-t*105)+.12*Math.sin(phase*2)*Math.exp(-t*24))*1.28)*edge(t,d,.001,.025);});
  if(name==='snare')return createWave(rate,d,seed,(t,i,n,rnd)=>{const x=rnd()*2-1;low+=.14*(x-low);const noise=x-low;return .82*Math.tanh((.75*noise*Math.exp(-t*13)+.48*Math.sin(TAU*182*t)*Math.exp(-t*20)+.19*Math.sin(TAU*339*t)*Math.exp(-t*35))*1.5)*edge(t,d,.001,.045);});
  if(name==='hat'||name==='openhat'||name==='crash')return createWave(rate,d,seed,(t,i,n,rnd)=>{const x=rnd()*2-1;low+=.34*(x-low);const metal=.18*Math.sin(TAU*4133*t)+.12*Math.sin(TAU*5817*t)+.08*Math.sin(TAU*7459*t);return (.63*(x-low)+metal)*Math.exp(-t*(name==='hat'?35:name==='openhat'?8:2.6))*edge(t,d,.001,.035);});
  if(name==='tom')return createWave(rate,d,seed,(t,i,n,rnd)=>{phase+=TAU*(frequency(note)+45*Math.exp(-t*24))/rate;return (.79*Math.sin(phase)+.09*(rnd()*2-1))*Math.exp(-t*11)*edge(t,d,.002,.025);});
  if(name==='anvil'||name==='gong')return createWave(rate,d,seed,(t,i,n,rnd)=>{const base=name==='gong'?108:267;let x=0;for(const [j,m] of [1,1.42,2.13,2.78,4.61,6.3].entries())x+=Math.sin(TAU*base*m*t)*Math.exp(-t*(2.2+j*2))/(1+j*.65);return .49*Math.tanh(x+.22*(rnd()*2-1)*Math.exp(-t*72))*edge(t,d,.002,.055);});
  throw new RangeError('Unknown instrument '+name);
}
const specs={
  'light-impact':[.23,120,14,.44,1.1], 'robot-impact':[.58,56,8,.72,1.0], 'critical-impact':[.88,43,6.2,.90,1.18], 'armor-hit':[.37,185,12,.51,1.52], 'blocked':[.48,220,9,.42,1.8], 'footstep':[.34,65,11,.48,.70], 'combo-impact':[.37,94,11,.71,1.30], 'uppercut':[.48,83,9,.78,1.36], 'slam':[.96,39,5.2,.88,.87], 'shield-break':[.74,244,8,.84,1.68], 'ricochet':[.35,360,13,.47,2.1], 'landing':[.66,44,7,.66,.75], 'debris':[.84,170,5,.69,1.57], 'contract-stamp':[.31,83,13,.62,1.08]
};
function makeEffect(id,rate=32000){
  let low=0,phase=0,phase2=0;
  if(['tape-glitch','contract-whisper','signal-loss','heartbeat'].includes(id)){
    const d={'tape-glitch':.8,'contract-whisper':1.4,'signal-loss':1.1,'heartbeat':1.05}[id];
    return createWave(rate,d,id,(t,i,n,rnd)=>{const noise=rnd()*2-1;low+=.075*(noise-low);let x;
      if(id==='heartbeat'){const a=t<.26?t:t-.26,amp=t<.26?1:.68;x=Math.sin(TAU*53*a)*Math.exp(-a*14)*amp+.16*noise*Math.exp(-a*28);}
      else if(id==='tape-glitch'){x=(noise-low)*(.25+.75*Math.sin(TAU*13*t)**6)+.2*Math.sin(TAU*167*t);x*=.5+.5*Math.sin(TAU*4*t)**2;}
      else if(id==='signal-loss'){phase+=TAU*(140+550*Math.pow(1-t/d,2))/rate;x=.43*Math.sin(phase)+.42*(noise-low);x*=Math.exp(-t*2.3);}
      else{phase+=TAU*(93+7*Math.sin(TAU*3*t))/rate;x=.21*Math.sin(phase)+.11*Math.sin(phase*2.011)+.13*Math.sin(phase*4.6)+.45*(noise-low)*(.5+.5*Math.sin(TAU*4.3*t)**2);x*=.55+.45*Math.sin(Math.PI*t/d);}
      return .69*Math.tanh(x*1.7)*edge(t,d,.012,.07);});
  }
  if(Object.hasOwn(specs,id)){
    // Material-specific impact design. Pitch belongs only to the short resonance,
    // not a musical note. The first transient occurs at the event itself.
    const [d,f,decay,noise,metal]=specs[id];let mid=0;
    const heavy=['robot-impact','critical-impact','slam','landing'].includes(id);
    const shield=id==='blocked'||id==='shield-break',scrape=id==='debris'||id==='ricochet',foot=id==='footstep',stamp=id==='contract-stamp';
    const ring=stamp?.025:foot?.09:heavy?.18:shield?.34:id==='armor-hit'?.38:scrape?.27:.22;
    const pulse=heavy?.91:stamp?.82:foot?.64:shield?.42:scrape?.23:.53;
    const crackLevel=id==='critical-impact'?.39:id==='shield-break'?.37:id==='slam'?.34:stamp?.13:.23;
    const taps=id==='shield-break'?[[.027,.58],[.071,.42],[.143,.27],[.28,.14]]:id==='debris'?[[.032,.6],[.097,.44],[.19,.31],[.33,.17],[.51,.10]]:foot?[[.064,.46]]:id==='landing'?[[.047,.39],[.13,.15]]:id==='combo-impact'?[[.042,.33]]:[];
    return createWave(rate,d,id,(t,i,n,rnd)=>{
      const x=rnd()*2-1;low+=lpAlpha(320,rate)*(x-low);mid+=lpAlpha(2900,rate)*(x-mid);const grit=(mid-low),sharp=x-mid;
      phase+=TAU*(f+f*(heavy?1.9:1.35)*Math.exp(-t*43))/rate;
      const mass=pulse*Math.sin(phase)*Math.exp(-t*decay*(stamp?1.35:1));
      const sub=heavy?.27*Math.sin(TAU*f*.67*t)*Math.exp(-t*decay*.85):0;
      const snap=crackLevel*(.72*grit+.28*sharp)*Math.exp(-t*82)+noise*.21*grit*Math.exp(-t*31);
      let resonance=0;const base=f*metal*(shield?3.3:heavy?2.9:3.8);
      for(const [j,m] of [1,1.47,2.17,3.08,4.53].entries())if(base*m<rate*.43)resonance+=Math.sin(TAU*base*m*t)*Math.exp(-t*(decay*(shield?.57:.87)+j*3.1))/(1+j*.9);
      let fragments=0;for(const [when,g] of taps){const elapsed=t-when;if(elapsed>=0){const e=Math.exp(-elapsed*(foot?34:58));fragments+=g*e*(.64*grit+.25*sharp+.11*Math.sin(TAU*(foot?f:base*1.7)*elapsed));}}
      let extra=0;if(id==='ricochet'){phase2+=TAU*(base*1.5*(1-t/d)+240)/rate;extra=.19*Math.sin(phase2)*Math.exp(-t*13);}
      if(id==='uppercut')extra=.18*grit*Math.sin(Math.PI*t/d)*Math.exp(-t*5);
      if(id==='slam')extra=.16*grit*Math.exp(-t*6.4);
      if(id==='critical-impact')extra=.11*sharp*Math.exp(-t*15);
      return .85*Math.tanh((mass+sub+snap+ring*resonance+fragments+extra)*1.63)*edge(t,d,.0015,.035);
    });}
  const machineDur={servo:.44,'motor-start':1.1,dash:.53,shutdown:.85,door:1.25,'motor-stop':.72,hydraulics:.75,charge:1.2,'energy-release':.55,repair:.85,scanner:.72,'reactor-idle':1.5,'menu-open':.26,'menu-close':.25};
  if(Object.hasOwn(machineDur,id)){
    const d=machineDur[id];return createWave(rate,d,id,(t,i,n,rnd)=>{const u=t/d,x=rnd()*2-1;low+=.16*(x-low);let f;
      switch(id){case 'servo':f=155+285*Math.sin(Math.PI*u);break;case 'motor-start':f=43+219*u*u;break;case 'shutdown':case 'motor-stop':f=210*(1-u)+34;break;case 'dash':f=64+590*Math.sin(Math.PI*u);break;case 'door':f=72+28*Math.sin(u*9);break;case 'hydraulics':f=82+45*Math.sin(u*8);break;case 'charge':f=92+440*u*u;break;case 'energy-release':f=510*(1-u)**2+55;break;case 'repair':f=240+80*Math.floor(u*4);break;case 'scanner':f=450+430*Math.sin(u*Math.PI);break;case 'reactor-idle':f=49+2*Math.sin(t*TAU*2.1);break;case 'menu-open':f=200+420*u;break;default:f=450-260*u;}
      phase+=TAU*f/rate;phase2+=TAU*f*2.037/rate;const motor=Math.tanh(Math.sin(phase)+.37*Math.sin(phase2)+.20*Math.sin(phase*4));
      const clank=(id==='door'||id==='hydraulics')?.46*Math.sin(TAU*105*t)*Math.exp(-Math.abs(t-d*.86)*48):0;
      const air=(id==='dash'||id==='energy-release'||id==='hydraulics')?.70:.23;const mod=id==='scanner'||id==='repair'?.55+.45*Math.sin(TAU*12*t)**2:.65+.16*Math.sin(TAU*19*t);
      return .64*Math.tanh((motor*mod+(x-low)*air+clank)*1.2)*edge(t,d,.014,.085);});
  }
  const tones={ 'overheat':[[0,880],[.16,659],[.32,880],[.48,659]],'ui-select':[[0,523],[.055,784]],'ui-confirm':[[0,440],[.085,659],[.17,880]],'ui-error':[[0,392],[.13,277]],'victory-sting':[[0,392],[.13,523],[.26,587],[.40,784],[.55,1046]],'defeat-sting':[[0,392],[.14,311],[.32,277],[.52,196]],'low-health':[[0,440],[.21,440],[.42,330]],'round-start':[[0,196],[.12,294],[.26,392],[.42,588]],'countdown':[[0,660],[.22,660],[.44,660],[.66,990]],'unlock':[[0,330],[.075,440],[.15,554],[.25,660],[.39,880]] };
  if(Object.hasOwn(tones,id)){const arr=tones[id],d=arr.at(-1)[0]+(id==='victory-sting'?.48:.16);return createWave(rate,d,id,(t)=>{let x=0;for(const [s,f] of arr){const a=t-s,l=id==='victory-sting'?.45:.14;if(a>=0&&a<l)x+=(Math.sin(TAU*f*a)+.25*Math.sin(TAU*f*2*a)+.10*Math.sin(TAU*f*3*a))*.35*edge(a,l,.008,.06);}return .72*Math.tanh(x);});}
  throw new RangeError('Unknown effect '+id);
}



const STEM_GAIN = Object.freeze({drums:.53,bass:.29,guitars:.46,atmosphere:.36});
// Separate scores are mixed by musical role, not the same preset.
const SCENE_MIX={
 'main-theme':[1.03,1.06,1.04,1.03],contract:[.85,1.19,.60,1.07],academy:[.62,.75,.76,1.25],workshop:[.97,1.16,.85,1.04],arena:[1.18,1.12,.98,.92],critical:[.86,.96,.86,1.0],boss:[1.0,.83,.92,1.1],victory:[.86,.85,.84,1.12],defeat:[.33,.60,.74,1.27]};
function toAudioBuffer(ctx, samples,rate=RENDER_RATE){const b=ctx.createBuffer(1,samples.length,rate);b.copyToChannel(samples,0);return b;}
async function renderStems(id,{sampleRate=RENDER_RATE,onProgress=()=>{}}={}){
  if(!Object.hasOwn(TRACKS,id)) throw new RangeError('Unknown track: '+id);
  if(!Number.isInteger(sampleRate)||sampleRate<16000||sampleRate>48000) throw new RangeError('Unsupported render sample rate');
  const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
  if(!Offline) throw new Error('OfflineAudioContext unavailable');
  const score=compose(id),beat=60/TRACKS[id].bpm/4,frames=Math.round(loopSeconds(id)*sampleRate),stems={};
  for(const [i,layer] of LAYERS.entries()){
    const channels=layer==='bass'?1:2,ctx=new Offline(channels,frames,sampleRate),bank=new Map();
    for(const e of score[layer]){
      const duration=Math.min(e.duration*beat,(frames/sampleRate-e.step*beat));if(duration<=0)continue;
      const key=`${e.instrument}:${e.note}:${duration.toFixed(6)}`;
      if(!bank.has(key))bank.set(key,toAudioBuffer(ctx,makeInstrument(e.instrument,e.note,duration,sampleRate),sampleRate));
      const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=bank.get(key);gain.gain.value=e.velocity*STEM_GAIN[layer]*SCENE_MIX[id][i];src.connect(gain);
      if(channels===2){const pan=ctx.createStereoPanner();pan.pan.value=e.pan;gain.connect(pan);pan.connect(ctx.destination);}else gain.connect(ctx.destination);
      src.start(e.step*beat);
    }
    const result=await ctx.startRendering();
    // Circular short room reflections, applied offline, no additional live nodes.
    if(layer==='atmosphere'||layer==='drums'){
      const taps=layer==='atmosphere'?(id==='defeat'||id==='boss'||id==='victory'?[[.043,.12],[.091,.12],[.159,.09],[.241,.075],[.337,.05],[.449,.035]]:id==='academy'?[[.061,.11],[.113,.08],[.217,.065],[.369,.042]]:id==='contract'?[[.073,.08],[.153,.06]]:[[.041,.09],[.103,.055],[.197,.034]]):[[.023,.06],[.047,.035]];
      const originals=Array.from({length:channels},(_,c)=>new Float32Array(result.getChannelData(c)));
      for(let c=0;c<channels;c++){
        const data=result.getChannelData(c),dry=originals[c],other=originals[1-c];
        for(const [seconds,g] of taps){const delay=Math.round((seconds+c*.011)*sampleRate);for(let j=0;j<frames;j++)data[j]+=(dry[(j+frames-delay)%frames]*.6+other[(j+frames-delay)%frames]*.4)*g;}
      }
    }
    // Prevent a discontinuity at the loop boundary; matched 3 ms edge ramps on every stem.
    const edge=Math.round(sampleRate*.003);
    for(let c=0;c<channels;c++){const data=result.getChannelData(c);for(let j=0;j<edge;j++){const gain=j/edge;data[j]*=gain;data[data.length-1-j]*=gain;}}
    stems[layer]=result;onProgress({layer,completed:i+1,total:LAYERS.length});
  }
  // Shared scene headroom: balance the maximum-intensity mix, preserving stem ratios.
  const lev=layerLevels(1,id);let peak=0;
  for(let c=0;c<2;c++){
    const vectors=LAYERS.map(k=>stems[k].getChannelData(Math.min(c,stems[k].numberOfChannels-1)));
    for(let j=0;j<frames;j++){let x=0;for(let k=0;k<LAYERS.length;k++)x+=vectors[k][j]*lev[LAYERS[k]];peak=Math.max(peak,Math.abs(x));}
  }
  const target=id==='defeat'?.50:id==='academy'?.65:id==='contract'?.72:.86;
  const scale=Math.min(2.4,target/Math.max(.001,peak));
  for(const b of Object.values(stems))for(let c=0;c<b.numberOfChannels;c++){const x=b.getChannelData(c);for(let j=0;j<frames;j++)x[j]*=scale;}
  return stems;
}
function stemBytes(stems){return Object.values(stems).reduce((n,b)=>n+b.length*b.numberOfChannels*4,0);}
function createMaster(ctx,destination,volume=.75){
  const input=ctx.createGain(),compressor=ctx.createDynamicsCompressor(),output=ctx.createGain();
  input.gain.value=.76;compressor.threshold.value=-12;compressor.knee.value=10;compressor.ratio.value=4;compressor.attack.value=.003;compressor.release.value=.12;output.gain.value=clamp01(volume);
  input.connect(compressor);compressor.connect(output);output.connect(destination);
  return {input,compressor,output};
}
async function renderPreview(id,{intensity=.85,volume=.85,sampleRate=RENDER_RATE}={}){
  const stems=await renderStems(id,{sampleRate}),frames=stems.drums.length,ctx=new OfflineAudioContext(2,frames,sampleRate),master=createMaster(ctx,ctx.destination,volume),levels=layerLevels(intensity,id);
  for(const layer of LAYERS){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=stems[layer];g.gain.value=levels[layer];s.connect(g);g.connect(master.input);s.start(0);}
  return ctx.startRendering();
}
// A listening arrangement of the exact game stems. Gain changes are bar-aligned.
async function renderArrangement(id,{passes=2,volume=.90,sampleRate=RENDER_RATE}={}){
  if(!Number.isInteger(passes)||passes<1||passes>3)throw new RangeError('passes must be 1..3');
  const stems=await renderStems(id,{sampleRate}),loop=stems.drums.duration,frames=stems.drums.length*passes;
  const ctx=new OfflineAudioContext(2,frames,sampleRate),master=createMaster(ctx,ctx.destination,volume),bars=TRACKS[id].bars,bar=loop/bars;
  const bus=ctx.createGain();bus.gain.setValueAtTime(0,0);bus.gain.linearRampToValueAtTime(1,.12);bus.gain.setValueAtTime(1,frames/sampleRate-.45);bus.gain.linearRampToValueAtTime(0,frames/sampleRate-.01);bus.connect(master.input);
  const variant=TRACKS[id].variant;
  const base=variant===2?.52:variant===8?.38:variant===4?.42:variant===5?.60:variant===3?.85:.78;
  for(const layer of LAYERS){const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=stems[layer];src.loop=true;src.loopEnd=loop;src.connect(g);g.connect(bus);
    let previous;for(let p=0;p<passes;p++)for(let b=0;b<bars;b+=4){const section=b/bars;let i=base+(p===0?-.22:.12)+(section>=.66?.18:section>=.5?-.14:0);i=clamp01(i);const time=p*loop+b*bar,target=layerLevels(i,id)[layer];if(time===0)g.gain.setValueAtTime(target,0);else{g.gain.setValueAtTime(previous,time);g.gain.linearRampToValueAtTime(target,time+.18);}previous=target;}
    src.start(0);src.stop(frames/sampleRate);
  }
  return ctx.startRendering();
}
function audioBufferToWav(buffer){
  const channels=buffer.numberOfChannels,len=buffer.length,rate=buffer.sampleRate,ab=new ArrayBuffer(44+len*channels*2),v=new DataView(ab);let p=0;
  const str=s=>{for(const c of s)v.setUint8(p++,c.charCodeAt(0));},u16=n=>{v.setUint16(p,n,true);p+=2;},u32=n=>{v.setUint32(p,n,true);p+=4;};
  str('RIFF');u32(ab.byteLength-8);str('WAVE');str('fmt ');u32(16);u16(1);u16(channels);u32(rate);u32(rate*channels*2);u16(channels*2);u16(16);str('data');u32(len*channels*2);
  const arrays=Array.from({length:channels},(_,c)=>buffer.getChannelData(c));
  for(let i=0;i<len;i++)for(let c=0;c<channels;c++){const x=Math.max(-1,Math.min(1,arrays[c][i]));v.setInt16(p,Math.round(x*(x<0?32768:32767)),true);p+=2;}
  return ab;
}






const DEFAULT_CACHE_LIMIT=64*1024*1024;
const IMPORTANT_EFFECTS=new Set(['robot-impact','critical-impact','shield-break','slam','low-health','overheat','round-start','victory-sting','defeat-sting','energy-release','blocked']);
function vector3(v){if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)))throw new TypeError("Expected a finite [x,y,z]");return v;}
class ForjaAudio {
  constructor({masterVolume=.75,musicVolume=.85,sfxVolume=.8,sampleRate=RENDER_RATE,maxVoices=MAX_SFX_VOICES,cacheLimitBytes=DEFAULT_CACHE_LIMIT}={}){
    if(!Number.isInteger(maxVoices)||maxVoices<1||maxVoices>32)throw new RangeError('maxVoices must be 1..32');
    if(!Number.isInteger(sampleRate)||sampleRate<16000||sampleRate>48000)throw new RangeError('sampleRate must be 16000..48000');
    this._vol={master:clamp01(masterVolume),music:clamp01(musicVolume),sfx:clamp01(sfxVolume)};this._rate=sampleRate;this._maxVoices=maxVoices;
    if(!Number.isSafeInteger(cacheLimitBytes)||cacheLimitBytes<1)throw new RangeError('Invalid cache budget');this._cacheLimit=cacheLimitBytes;this._duck=1;this._intensity=.7;this._cache=new Map();this._pending=new Map();this._queue=Promise.resolve();this._effects=new Map();this._voices=new Set();this._retiring=new Set();this._playing=null;this._request=0;this._ctx=null;this._disposed=false;this._manual={};this._combat=false;this._combatTracks=new Set();this._metrics={droppedSfx:0,blockedColdRequests:0,sfxCalls:0,sfxSchedulingMaxMs:0,sfxSchedulingTotalMs:0};
  }
  _assert(){if(this._disposed)throw new Error('Audio engine disposed');}
  _ready(){this._assert();if(!this._ctx||this._ctx.state==='closed')throw new Error('Call initialize() from a user gesture first');return this._ctx;}
  async initialize(){
    this._assert();if(!this._ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw new Error('Web Audio API unavailable');
      const ctx=this._ctx=new C({latencyHint:'interactive'});const master=this._master=createMaster(ctx,ctx.destination,this._vol.master);
      this._music=ctx.createGain();this._sfx=ctx.createGain();this._music.gain.value=this._vol.music;this._sfx.gain.value=this._vol.sfx;this._duckBus=ctx.createGain();this._duckBus.gain.value=this._duck;this._music.connect(this._duckBus);this._duckBus.connect(master.input);this._sfx.connect(master.input);
      this._analyser=ctx.createAnalyser();this._analyser.fftSize=1024;master.output.connect(this._analyser);
    }
    if(this._ctx.state!=='running')await this._ctx.resume();return this;
  }
  _trim(protect){
    let total=[...this._cache.values()].reduce((n,s)=>n+stemBytes(s),0);
    for(const [id,stems] of this._cache){if(total<=this._cacheLimit)break;if(id===protect||id===this._playing?.id||this._combatTracks.has(id))continue;this._cache.delete(id);total-=stemBytes(stems);}
  }
  async _load(id,onProgress){
    this._assert();if(!Object.hasOwn(TRACKS,id))throw new RangeError('Unknown track: '+id);
    if(this._cache.has(id)){const s=this._cache.get(id);this._cache.delete(id);this._cache.set(id,s);return s;}
    if(this._combat){this._metrics.blockedColdRequests++;throw new Error('Combat guard: prepare music before entering battle');}
    if(this._pending.has(id))return this._pending.get(id);
    const job=this._queue.then(async()=>{this._assert();if(this._cache.has(id))return this._cache.get(id);
      const stems=await renderStems(id,{sampleRate:this._rate,onProgress});this._assert();this._cache.set(id,stems);this._trim(id);return stems;});
    this._queue=job.catch(()=>{});this._pending.set(id,job);
    try{return await job;}finally{this._pending.delete(id);}
  }
  async prepareMusic(id,{onProgress}={}){const s=await this._load(id,onProgress);return {id,duration:s.drums.duration,bytes:stemBytes(s)};}
  _ramp(param,value,seconds=.045){const now=this._ctx.currentTime; if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);else{const v=param.value;param.cancelScheduledValues(now);param.setValueAtTime(v,now);}param.linearRampToValueAtTime(value,now+seconds);}
  _retire(p,fade){
    if(!p)return;const ctx=this._ctx;
    // Keep only one crossfade tail. A third rapid switch stops the older tail immediately.
    for(const prior of this._retiring){for(const src of prior.sources){try{src.stop(ctx.currentTime);}catch{}}}
    this._retiring.add(p);this._ramp(p.bus.gain,0,fade);const stop=ctx.currentTime+fade+.015;
    for(const src of p.sources){try{src.stop(stop);}catch{}}
  }
  async playMusic(id,{intensity=this._intensity,loop=!(id==='victory'||id==='defeat'),fade=.14,onProgress}={}){
    const ctx=this._ready();if(!Object.hasOwn(TRACKS,id))throw new RangeError('Unknown track: '+id);const i=clamp01(intensity),f=Math.max(.01,Math.min(2,Number.isFinite(fade)?fade:.14));const token=++this._request;
    if(this._combat&&!this._cache.has(id)){this._metrics.blockedColdRequests++;return false;}
    const stems=await this._load(id,onProgress);if(this._disposed||token!==this._request)return false;
    this._intensity=i;this._manual={};this._retire(this._playing,f);
    const bus=ctx.createGain();bus.gain.value=0;bus.connect(this._music);const p={id,bus,sources:[],gains:{},remaining:LAYERS.length};this._playing=p;
    const levels=layerLevels(i,id),when=ctx.currentTime+.035;
    for(const layer of LAYERS){const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=stems[layer];src.loop=!!loop;src.loopEnd=stems[layer].duration;g.gain.value=levels[layer];src.connect(g);g.connect(bus);p.sources.push(src);p.gains[layer]=g;
      src.onended=()=>{src.disconnect();g.disconnect();if(--p.remaining===0){bus.disconnect();this._retiring.delete(p);if(this._playing===p)this._playing=null;this._trim();}};src.start(when);}
    bus.gain.setValueAtTime(0,when);bus.gain.linearRampToValueAtTime(1,when+f);this._trim(id);return true;
  }
  stopMusic(fade=.12){this._assert();++this._request;if(this._playing){this._retire(this._playing,Math.max(.01,Math.min(2,Number.isFinite(fade)?fade:.12)));this._playing=null;}}
  setIntensity(value){this._assert();this._intensity=clamp01(value);if(this._playing){const l=layerLevels(this._intensity,this._playing.id);for(const k of LAYERS)if(!Object.hasOwn(this._manual,k))this._ramp(this._playing.gains[k].gain,l[k],.30);}}
  setLayerVolume(layer,value){this._assert();if(!LAYERS.includes(layer))throw new RangeError('Unknown layer');this._manual[layer]=clamp01(value);if(this._playing)this._ramp(this._playing.gains[layer].gain,this._manual[layer]);}
  resetLayers(){this._assert();this._manual={};this.setIntensity(this._intensity);}
  _volume(key,v){this._assert();this._vol[key]=clamp01(v);const node={master:this._master?.output,music:this._music,sfx:this._sfx}[key];if(node)this._ramp(node.gain,this._vol[key]);}
  setMasterVolume(v){this._volume('master',v);}setMusicVolume(v){this._volume('music',v);}setSfxVolume(v){this._volume('sfx',v);}
  preloadEffects(){const ctx=this._ready();if(this._combat&&this._effects.size!==Object.keys(SFX).length)throw new Error('Combat guard: no effect synthesis during battle');for(const id of Object.keys(SFX))if(!this._effects.has(id))this._effects.set(id,toAudioBuffer(ctx,makeEffect(id,this._rate),this._rate));return this._effects.size;}
  // Explicit readiness gate: no synth, render or network dependency after combat starts.
  beginCombat({tracks=[]}={}){
    this._ready();if(!Array.isArray(tracks))throw new TypeError('tracks must be an array');
    if(this._pending.size)throw new Error('Wait for music preparation');
    if(this._effects.size!==Object.keys(SFX).length)throw new Error('Preload all effects before combat');
    for(const id of tracks)if(!this._cache.has(id))throw new Error('Track is not prepared: '+id);
    this._combatTracks=new Set(tracks);this._combat=true;return this.getDiagnostics();
  }
  endCombat(){this._assert();this._combat=false;this._combatTracks.clear();this._trim();}
  isMusicPrepared(id){this._assert();return this._cache.has(id);}
  releaseMusic(id){this._assert();if(this._combat||this._playing?.id===id||this._pending.has(id))return false;return this._cache.delete(id);}

  setDucking(value){this._assert();this._duck=clamp01(value);if(this._duckBus)this._ramp(this._duckBus.gain,this._duck,.18);}
  setListener({position=[0,0,0],forward=[0,0,-1],up=[0,1,0]}={}){
    const ctx=this._ready(),l=ctx.listener;vector3(position);vector3(forward);vector3(up);
    const cross=[forward[1]*up[2]-forward[2]*up[1],forward[2]*up[0]-forward[0]*up[2],forward[0]*up[1]-forward[1]*up[0]];
    if(Math.hypot(...cross)<1e-8)throw new RangeError('Listener orientation must be non-collinear');
    const now=ctx.currentTime;
    if(l.positionX){for(const [keys,v] of [[['positionX','positionY','positionZ'],position],[['forwardX','forwardY','forwardZ'],forward],[['upX','upY','upZ'],up]])keys.forEach((k,i)=>l[k].setValueAtTime(v[i],now));}
    else{l.setPosition(...position);l.setOrientation(...forward,...up);}
  }
  playSFX(id,{volume=1,pan=0,rate=1,position,spatialModel='equalpower'}={}){
    const ctx=this._ready();if(!Object.hasOwn(SFX,id))throw new RangeError('Unknown effect: '+id);if(!Number.isFinite(pan)||!Number.isFinite(rate))throw new TypeError('Invalid pan or rate');const v=clamp01(volume);if(position!==undefined)vector3(position);if(!['equalpower','HRTF'].includes(spatialModel))throw new RangeError('Invalid spatial model');
    const start=performance.now();
    // Reserve up to two voices for gameplay-critical cues in combat. No voice
    // stealing tails, which could violate the physical node cap.
    const reserved=this._combat?Math.min(2,Math.floor(this._maxVoices/3)):0;
    const limit=IMPORTANT_EFFECTS.has(id)?this._maxVoices:this._maxVoices-reserved;
    if(this._voices.size>=limit){this._metrics.droppedSfx++;return false;}
    if(!this._effects.has(id)){if(this._combat){this._metrics.blockedColdRequests++;return false;}this._effects.set(id,toAudioBuffer(ctx,makeEffect(id,this._rate),this._rate));}
    const src=ctx.createBufferSource(),g=ctx.createGain(),p=position===undefined?ctx.createStereoPanner():ctx.createPanner();src.buffer=this._effects.get(id);src.playbackRate.value=Math.max(.5,Math.min(2,rate));g.gain.value=v;
    if(position===undefined)p.pan.value=Math.max(-1,Math.min(1,pan));else{p.panningModel=spatialModel;p.distanceModel='inverse';p.refDistance=2;p.maxDistance=60;p.rolloffFactor=1;if(p.positionX){p.positionX.value=position[0];p.positionY.value=position[1];p.positionZ.value=position[2];}else p.setPosition(...position);}
    src.connect(g);g.connect(p);p.connect(this._sfx);
    const voice={src,g,p};this._voices.add(voice);src.onended=()=>{src.disconnect();g.disconnect();p.disconnect();this._voices.delete(voice);};src.start();const ms=performance.now()-start;this._metrics.sfxCalls++;this._metrics.sfxSchedulingMaxMs=Math.max(this._metrics.sfxSchedulingMaxMs,ms);this._metrics.sfxSchedulingTotalMs+=ms;return true;
  }
  getAnalyser(){return this._analyser||null;}
  getDiagnostics(){return {state:this._disposed?'disposed':this._ctx?.state||'uninitialized',track:this._playing?.id||null,intensity:this._intensity,activeSfx:this._voices.size,maxSfxVoices:this._maxVoices,cacheLimitBytes:this._cacheLimit,ducking:this._duck,cachedTracks:[...this._cache.keys()],cachedMusicBytes:[...this._cache.values()].reduce((n,s)=>n+stemBytes(s),0),cachedSfxBytes:[...this._effects.values()].reduce((n,b)=>n+b.length*b.numberOfChannels*4,0),musicSources:(this._playing?this._playing.remaining:0)+[...this._retiring].reduce((n,p)=>n+p.remaining,0),sampleRate:this._ctx?.sampleRate||null,renderSampleRate:this._rate,pendingTracks:this._pending.size,combatMode:this._combat,protectedTracks:[...this._combatTracks],effectsPrepared:this._effects.size,baseLatencySeconds:this._ctx?.baseLatency??null,outputLatencySeconds:this._ctx?.outputLatency??null,...this._metrics};}
  async suspend(){const ctx=this._ready();if(ctx.state==='running')await ctx.suspend();}
  async resume(){return this.initialize();}
  async dispose(){if(this._disposed)return;this._disposed=true;++this._request;
    const groups=new Set([...this._retiring,...(this._playing?[this._playing]:[])]);
    for(const p of groups){for(const s of p.sources){s.onended=null;try{s.stop();}catch{}s.disconnect();}for(const g of Object.values(p.gains))g.disconnect();p.bus.disconnect();}
    for(const {src,g,p} of this._voices){src.onended=null;try{src.stop();}catch{}src.disconnect();g.disconnect();p.disconnect();}
    this._combat=false;this._combatTracks.clear();this._voices.clear();this._retiring.clear();this._playing=null;this._cache.clear();this._effects.clear();this._pending.clear();
    if(this._ctx&&this._ctx.state!=='closed')await this._ctx.close();this._analyser=null;
  }
}

export const VERSION="1.4.0";
export { ForjaAudio,TRACKS,LAYERS,SFX,SCENES,RENDER_RATE,MAX_SFX_VOICES,loopSeconds,layerLevels,renderStems,renderPreview,renderArrangement,audioBufferToWav };
