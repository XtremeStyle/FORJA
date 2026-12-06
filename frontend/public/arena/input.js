/** Input state is independent of DOM; a pointer owns each control until release. */
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function joystick(x,y,radius=1,deadzone=.16){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!(radius>0)||deadzone<0||deadzone>=1)return {throttle:0,turn:0,x:0,y:0};
 const d=Math.hypot(x,y)/radius;if(d<=deadzone)return {throttle:0,turn:0,x:0,y:0};
 const m=clamp((d-deadzone)/(1-deadzone),0,1),ux=x/(d*radius),uy=y/(d*radius);
 return {throttle:-uy*m,turn:-ux*m,x:ux*Math.min(d,1),y:uy*Math.min(d,1)};
}
export class TouchInput{
 constructor(){this.owners=new Map();this.players=[this.empty(),this.empty()]}
 empty(){return {throttle:0,turn:0,action:false,boost:false,recover:false}}
 claim(id,player,control){if(![0,1].includes(player)||!['stick','action','boost','recover'].includes(control)||this.owners.has(id)||[...this.owners.values()].some(v=>v.player===player&&v.control===control))return false;this.owners.set(id,{player,control});if(control!=='stick')this.players[player][control]=true;return true}
 move(id,x,y,radius){const v=this.owners.get(id);if(!v||v.control!=='stick')return null;const result=joystick(x,y,radius);Object.assign(this.players[v.player],{throttle:result.throttle,turn:result.turn});return result}
 release(id){const v=this.owners.get(id);if(!v)return;this.owners.delete(id);if(v.control==='stick'){this.players[v.player].throttle=0;this.players[v.player].turn=0}else this.players[v.player][v.control]=false}
 clear(){this.owners.clear();this.players=[this.empty(),this.empty()]}
 get(player){return {...(this.players[player]||this.empty())}}
}
export function bindTouch(root,state,active){
 const abort=new AbortController(),opts={signal:abort.signal};
 const reset=()=>{state.clear();root.querySelectorAll('[data-touch]').forEach(e=>{e.classList.remove('held');e.style.setProperty('--x','0px');e.style.setProperty('--y','0px')})};
 for(const el of root.querySelectorAll('[data-touch]')){
  const player=Number(el.dataset.player),control=el.dataset.touch;
  const move=e=>{if(control!=='stick')return;const r=el.getBoundingClientRect(),radius=Math.min(r.width,r.height)*.34;const q=state.move(e.pointerId,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,radius);if(q){el.style.setProperty('--x',`${q.x*radius}px`);el.style.setProperty('--y',`${q.y*radius}px`)}};
  el.addEventListener('pointerdown',e=>{if(!active()||!state.claim(e.pointerId,player,control))return;e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('held');move(e)},opts);
  el.addEventListener('pointermove',move,opts);
  const release=e=>{if(!state.owners.has(e.pointerId))return;state.release(e.pointerId);el.classList.remove('held');el.style.setProperty('--x','0px');el.style.setProperty('--y','0px')};
  for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,release,opts);
  el.addEventListener('contextmenu',e=>e.preventDefault(),opts);
 }
 return {reset,destroy(){reset();abort.abort()}};
}
