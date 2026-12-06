/** Input state is independent of DOM; a pointer owns each control until release. */
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const DEFAULT_TOUCH_SETTINGS=Object.freeze({layout:'right',style:'fixed',sensitivity:1,deadzone:.16,size:1,opacity:.9});
export function normalizeTouchSettings(value={}){
 const number=(key,fallback,min,max)=>Number.isFinite(value?.[key])?clamp(value[key],min,max):fallback;
 return {layout:['right','left'].includes(value?.layout)?value.layout:DEFAULT_TOUCH_SETTINGS.layout,style:['fixed','floating'].includes(value?.style)?value.style:DEFAULT_TOUCH_SETTINGS.style,sensitivity:number('sensitivity',1,.5,1.5),deadzone:number('deadzone',.16,.05,.35),size:number('size',1,.8,1.3),opacity:number('opacity',.9,.45,1)};
}
export function joystick(x,y,radius=1,deadzone=.16,sensitivity=1){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!(radius>0)||deadzone<0||deadzone>=1||!(sensitivity>0))return {throttle:0,turn:0,x:0,y:0};
 const d=Math.hypot(x,y)/radius;if(d<=deadzone)return {throttle:0,turn:0,x:0,y:0};
 const m=clamp((d-deadzone)/(1-deadzone)*sensitivity,0,1),ux=x/(d*radius),uy=y/(d*radius);
 return {throttle:uy===0?0:-uy*m,turn:ux===0?0:-ux*m,x:ux===0?0:ux*Math.min(d,1),y:uy===0?0:uy*Math.min(d,1)};
}
export class TouchInput{
 constructor(settings={}){this.owners=new Map();this.players=[this.empty(),this.empty()];this.configure(settings)}
 empty(){return {throttle:0,turn:0,action:false,boost:false,recover:false}}
 configure(settings={}){this.settings=normalizeTouchSettings(settings);return this.settings}
 claim(id,player,control,origin=null){if(![0,1].includes(player)||!['stick','action','boost','recover'].includes(control)||this.owners.has(id)||[...this.owners.values()].some(v=>v.player===player&&v.control===control))return false;this.owners.set(id,{player,control,origin});if(control!=='stick')this.players[player][control]=true;return true}
 move(id,x,y,radius,settings=this.settings){const v=this.owners.get(id);if(!v||v.control!=='stick')return null;const result=joystick(x,y,radius,settings.deadzone,settings.sensitivity);Object.assign(this.players[v.player],{throttle:result.throttle,turn:result.turn});return result}
 release(id){const v=this.owners.get(id);if(!v)return;this.owners.delete(id);if(v.control==='stick'){this.players[v.player].throttle=0;this.players[v.player].turn=0}else this.players[v.player][v.control]=false}
 clear(){this.owners.clear();this.players=[this.empty(),this.empty()]}
 get(player){return {...(this.players[player]||this.empty())}}
}
export function bindTouch(root,state,active,settings=()=>state.settings){
 const abort=new AbortController(),opts={signal:abort.signal};
 const clearVisuals=()=>root.querySelectorAll('[data-touch]').forEach(e=>{e.classList.remove('held');e.style.setProperty('--x','0px');e.style.setProperty('--y','0px');e.style.removeProperty('--origin-x');e.style.removeProperty('--origin-y')});
 const reset=()=>{state.clear();clearVisuals()};
 for(const el of root.querySelectorAll('[data-touch]')){
  const player=Number(el.dataset.player),control=el.dataset.touch;
  const move=e=>{if(control!=='stick')return;const owner=state.owners.get(e.pointerId);if(!owner)return;const r=el.getBoundingClientRect(),config=normalizeTouchSettings(settings()),origin=owner.origin||{x:r.left+r.width/2,y:r.top+r.height/2},radius=Math.min(r.width,r.height)*.34;const q=state.move(e.pointerId,e.clientX-origin.x,e.clientY-origin.y,radius,config);if(q){el.style.setProperty('--x',`${q.x*radius}px`);el.style.setProperty('--y',`${q.y*radius}px`)}};
  el.addEventListener('pointerdown',e=>{if(!active()||e.button!==0||!state.claim(e.pointerId,player,control))return;e.preventDefault();const r=el.getBoundingClientRect(),config=normalizeTouchSettings(settings()),origin=control==='stick'?(config.style==='floating'?{x:e.clientX,y:e.clientY}:{x:r.left+r.width/2,y:r.top+r.height/2}):null;state.owners.get(e.pointerId).origin=origin;try{el.setPointerCapture(e.pointerId)}catch{state.release(e.pointerId);return}if(origin&&config.style==='floating'){el.style.setProperty('--origin-x',`${origin.x-r.left}px`);el.style.setProperty('--origin-y',`${origin.y-r.top}px`)}el.classList.add('held');move(e)},opts);
  el.addEventListener('pointermove',move,opts);
  const release=e=>{if(!state.owners.has(e.pointerId))return;state.release(e.pointerId);if(![...state.owners.values()].some(v=>v.player===player&&v.control===control)){el.classList.remove('held');el.style.setProperty('--x','0px');el.style.setProperty('--y','0px');el.style.removeProperty('--origin-x');el.style.removeProperty('--origin-y')}};
  for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,release,opts);
  el.addEventListener('contextmenu',e=>e.preventDefault(),opts);
 }
 const doc=root.ownerDocument,win=doc.defaultView;
 win?.addEventListener('blur',reset,opts);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)reset()},opts);win?.addEventListener('orientationchange',reset,opts);win?.addEventListener('resize',()=>{if(screen.orientation?.type)reset()},opts);
 return {reset,destroy(){reset();abort.abort()}};
}
