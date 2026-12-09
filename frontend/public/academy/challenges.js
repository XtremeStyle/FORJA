/** Fictional grid simulator. Java independently validates the bounded DSL. */
export const COMMANDS=Object.freeze({
 F:{name:'Avanzar',symbol:'↑',kind:'move'},L:{name:'Izquierda',symbol:'↶',kind:'turn'},R:{name:'Derecha',symbol:'↷',kind:'turn'},
 B2:{name:'Repetir ×2',symbol:'2×',kind:'loop',advanced:true},B3:{name:'Repetir ×3',symbol:'3×',kind:'loop',advanced:true},
 E:{name:'Fin del ciclo',symbol:'↵',kind:'loop',advanced:true},C:{name:'Sensor frontal',symbol:'◇',kind:'sensor',advanced:true}
});
export const CHALLENGES=Object.freeze([
 {id:'first',name:'Primer circuito',description:'Llega al punto de calibración sin tocar los obstáculos.',size:5,start:[0,4,0],goal:[2,1],blocked:['0,1','1,3'],limit:12,xp:100},
 {id:'route',name:'Ruta de servicio',description:'Encuentra una ruta válida alrededor de las zonas cerradas.',size:6,start:[0,5,0],goal:[5,0],blocked:['0,2','1,2','2,2','3,2','3,3','3,4','4,0'],limit:22,xp:150},
 {id:'precision',name:'Precisión',description:'Planifica giros y desplazamientos en un recorrido más estrecho.',size:6,start:[1,5,1],goal:[4,0],blocked:['2,5','2,4','2,3','4,4','4,3','4,2','0,1','1,1','3,1'],limit:28,xp:200},
 {id:'cycles',name:'Patrón orbital',description:'Agrupa movimientos repetidos. Llega a la meta usando al menos un ciclo.',size:7,start:[0,6,0],goal:[3,0],blocked:['1,2','2,2','3,2','4,2','5,2','5,4'],limit:12,xp:200,advanced:true,requiresLoop:true},
 {id:'sensor',name:'Decisión autónoma',description:'Usa el sensor frontal: si el camino está libre, avanza; si está bloqueado, gira a la derecha. Debes ejecutar ambas decisiones.',size:6,start:[0,5,0],goal:[3,3],blocked:['0,2','1,2','2,2','3,2','5,4'],limit:16,xp:250,advanced:true},
 {id:'relay',name:'Relevo de balizas',description:'Activa las dos balizas en orden y llega al panel de salida. Reutiliza un ciclo para cubrir los tramos.',size:7,start:[0,6,0],goal:[3,0],blocked:['2,5','1,3','2,3','4,3','5,2','5,1'],checkpoints:[[0,4],[3,4]],requiresLoop:true,limit:12,xp:300,advanced:true}
].map(c=>Object.freeze({...c,start:Object.freeze(c.start),goal:Object.freeze(c.goal),blocked:Object.freeze(c.blocked),checkpoints:Object.freeze((c.checkpoints||[]).map(Object.freeze))})));
export const MAX_STEPS=64,MAX_DEPTH=2;
export function compile(challenge,program){
 if(!challenge||!Array.isArray(program)||!program.length||program.length>challenge.limit)return null;
 let index=0,loop=false;
 function block(depth){const result=[];while(index<program.length){
  const at=index,cmd=program[index++];if(typeof cmd!=='string'||!Object.hasOwn(COMMANDS,cmd)||(!challenge.advanced&&COMMANDS[cmd].advanced))throw Error('invalid');
  if(cmd==='E'){if(!depth||!result.length)throw Error('invalid');return result;}
  if(cmd==='B2'||cmd==='B3'){if(depth>=MAX_DEPTH)throw Error('invalid');loop=true;const child=block(depth+1),repeats=cmd==='B2'?2:3;if(result.length+child.length*repeats>MAX_STEPS)throw Error('invalid');for(let i=0;i<repeats;i++)result.push(...child);}
  else result.push({cmd,at});if(result.length>MAX_STEPS)throw Error('invalid');
 }if(depth)throw Error('invalid');return result;}
 try{const steps=block(0);return steps.length?{steps,loop}:null;}catch{return null;}
}
export function simulate(challenge,program){
 const compiled=compile(challenge,program);if(!compiled)return {ok:false,reason:'invalid',frames:[]};
 let [x,y,d]=challenge.start,seenClear=false,seenBlocked=false,checkpoint=0;const checkpoints=challenge.checkpoints||[],frames=[{x,y,d,index:-1,decision:null,checkpoint}],steps=[[0,-1],[1,0],[0,1],[-1,0]];
 for(const {cmd,at} of compiled.steps){const nx=x+steps[d][0],ny=y+steps[d][1],clear=nx>=0&&ny>=0&&nx<challenge.size&&ny<challenge.size&&!challenge.blocked.includes(`${nx},${ny}`);let decision=null;
  if(cmd==='L')d=(d+3)%4;else if(cmd==='R')d=(d+1)%4;else if(cmd==='C'){if(clear){x=nx;y=ny;seenClear=true;decision='clear';}else{d=(d+1)%4;seenBlocked=true;decision='blocked';}}else {if(!clear)return {ok:false,reason:'collision',frames,failedIndex:at,blocked:[nx,ny]};x=nx;y=ny;}
  if((cmd==='F'||cmd==='C'&&decision==='clear')&&checkpoint<checkpoints.length&&x===checkpoints[checkpoint][0]&&y===checkpoints[checkpoint][1])checkpoint++;
  frames.push({x,y,d,index:at,decision,checkpoint});}
 const atGoal=x===challenge.goal[0]&&y===challenge.goal[1],objective=(!challenge.requiresLoop||compiled.loop)&&checkpoint===checkpoints.length&&(!['sensor'].includes(challenge.id)||(seenClear&&seenBlocked));
 return {ok:atGoal&&objective,reason:!atGoal?'unfinished':objective?'goal':'objective',frames};
}

/** Structural validation for the private Championship profile returned by the server. */
export function validLeagueProfile(p){
 return !!p&&typeof p.visible==='boolean'&&Array.isArray(p.bests)&&p.bests.length<=CHALLENGES.length&&p.solved===p.bests.length&&p.bests.every(b=>b&&typeof b==='object')&&new Set(p.bests.map(b=>b.challenge)).size===p.bests.length&&p.bests.every(b=>CHALLENGES.some(c=>c.id===b.challenge)&&Number.isInteger(b.steps)&&b.steps>=1&&b.steps<=MAX_STEPS)&&p.totalSteps===p.bests.reduce((n,b)=>n+b.steps,0);
}
