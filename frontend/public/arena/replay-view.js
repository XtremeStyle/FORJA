import {Renderer} from '../legacy/render3d.js';
const LegacyRenderer=Renderer;
import {Game} from '../legacy/engine.js';
import {replayFrame} from '../legacy/replay.js';

// An isolated viewer: no game loop, inputs, audio or scoring side effects.
export function createReplayView({canvas,range,toggle,clock,game,clip,motion}) {
  const r=new (game.r.kind==='Three.js'?game.r.constructor:LegacyRenderer)(canvas);r.cacheStatic?.(game.staticScene);
  const scene={r,canvas,arena:game.arena,staticScene:game.staticScene,
    shared:true,config:{quality:'auto',motion:false,mode:'replay'},renderScale:r.kind==='CPU 3D'?.85:1,shake:0,
    posePrevious:[],poseCurrent:[],frameAlpha:1};
  let position=0,playing=false,disposed=false,raf=0,previous=0,lastDraw=0;
  const draw=()=>{
    if(disposed)return;
    const f=replayFrame(clip,position);
    Object.assign(scene,{bots:f.bots,pickups:f.pickups,particles:f.particles,projectiles:f.projectiles,t:f.time});
    if(motion){
      const [a,b]=f.bots, x=(a.x+b.x)/2, z=(a.z+b.z)/2;
      const spread=Math.hypot(a.x-b.x,a.z-b.z), distance=Math.max(4.8,3.2+spread*.8);
      const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
      scene.cameraOverride=[{eye:[x+distance*.82,3.4+spread*.33,z+distance],at:[x,.5,z],fov:Math.min(1.3,.86+Math.max(0,1.4-ratio)*.25)}];
    }
    Game.prototype.render.call(scene);
    range.value=String(position);
    clock.textContent=`${position.toFixed(1)} / ${clip.duration.toFixed(1)} s`;
  };
  const stop=()=>{playing=false;cancelAnimationFrame(raf);raf=0;previous=0;lastDraw=0;toggle.textContent='Reproducir';};
  function tick(now) {
    if(!playing||disposed)return;
    if(previous)position=Math.min(clip.duration,position+(now-previous)/1000*.75);
    previous=now;
    if(!lastDraw||now-lastDraw>=66||position===clip.duration){draw();lastDraw=now;}
    if(position>=clip.duration)stop();else raf=requestAnimationFrame(tick);
  }
  function play() {if(disposed||playing)return;if(position>=clip.duration)position=0;playing=true;toggle.textContent='Pausar';raf=requestAnimationFrame(tick);}
  range.max=String(clip.duration);range.step='.01';
  try { draw(); } catch (error) { r.dispose(); throw error; }
  toggle.onclick=()=>playing?stop():play();
  range.oninput=()=>{stop();position=Math.min(clip.duration,Math.max(0,Number(range.value)||0));draw();};
  const hide=()=>{if(document.hidden)stop();};
  document.addEventListener('visibilitychange',hide);
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(!playing)draw()}):null;resize?.observe(canvas);
  if(motion)play();
  return {dispose(){if(disposed)return;stop();disposed=true;resize?.disconnect();document.removeEventListener('visibilitychange',hide);range.oninput=null;toggle.onclick=null;r.dispose();}};
}
