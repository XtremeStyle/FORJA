// Bounded, local-only visual recording. No input replay, physics resimulation or server rewards.
const SAMPLE_SECONDS = 0.1;
const MAX_FRAMES = 80;
const MAX_PARTICLES = 20;
const MAX_PULSES = 4;
const POSE_FIELDS = ['x','y','z','face','wheel','flip','roll','spinAngle','active','hit'];

function captureFrame(game) {
  return {
    time: game.simTime,
    round: game.round,
    timer: game.timer,
    score: [...game.score],
    bots: game.bots.map(b => ({
      ...Object.fromEntries(POSE_FIELDS.map(key => [key, b[key] || 0])),
      m: b.m, i: b.i, hp: b.hp, damageStage: b.damageStage,
      buffs: {shield: b.buffs.shield}, color: [...b.color], team: [...b.team]
    })),
    pickups: game.pickups.map(p => ({x:p.x,z:p.z,type:p.type,cooldown:p.cooldown})),
    projectiles: game.projectiles?.slice(0, MAX_PULSES).map(pulse => ({ ...pulse })) ?? [],
    particles: game.particles.slice(-MAX_PARTICLES).map(p => ({...p,color:[...p.color]}))
  };
}

export class ReplayBuffer {
  constructor() { this.frames=[]; this.highlight=null; this.round=0; this.last=-Infinity; this.damage=0; }
  beginRound(round, damage=0) {
    this.round=round; this.frames=[]; this.last=-Infinity; this.damage=damage;
  }
  observe(game, force=false) {
    const damage=game.stats.reduce((sum,s)=>sum+s.damage,0);
    if(game.round!==this.round)this.beginRound(game.round,damage);
    const impact=Math.max(0,damage-this.damage);
    this.damage=damage;
    if(game.simTime===this.last||(!force&&!impact&&game.simTime-this.last<SAMPLE_SECONDS-1e-6))return;
    const frame=captureFrame(game);
    this.last=frame.time;
    this.frames.push(frame);
    if(this.frames.length>MAX_FRAMES)this.frames.shift();
    if(impact>0&&(!this.highlight||impact>this.highlight.damage)) {
      this.highlight={round:frame.round,damage:impact,impactTime:frame.time,end:frame.time+2,
        frames:this.frames.filter(f=>f.time>=frame.time-3)};
    } else if(this.highlight?.round===frame.round&&frame.time<=this.highlight.end&&this.highlight.frames.length<MAX_FRAMES) {
      this.highlight.frames.push(frame);
    }
  }
  clip() {
    const h=this.highlight;
    const frames=(h?.frames.length>=2?h.frames:this.frames).slice();
    if(frames.length<2||frames.at(-1).time<=frames[0].time)return null;
    const isHighlight=!!h&&h.frames.length>=2;
    return {frames,round:frames[0].round,damage:isHighlight?h.damage:0,
      impactAt:isHighlight?h.impactTime-frames[0].time:null,
      duration:frames.at(-1).time-frames[0].time};
  }
}

const mix=(a,b,f)=>a+(b-a)*f;
const angleMix=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
export function replayFrame(clip, seconds) {
  const frames=clip.frames;
  const target=frames[0].time+Math.min(clip.duration,Math.max(0,Number.isFinite(seconds)?seconds:0));
  let hi=frames.findIndex(frame=>frame.time>=target);
  if(hi<0)hi=frames.length-1;
  if(hi===0)return frames[0];
  const a=frames[hi-1],b=frames[hi];
  if(target===b.time)return b;
  const f=(target-a.time)/Math.max(1e-6,b.time-a.time);
  return {...a,time:target,bots:a.bots.map((bot,i)=>({...bot,
    ...Object.fromEntries(POSE_FIELDS.map(key=>[key,key==='face'?angleMix(bot[key],b.bots[i][key],f):mix(bot[key],b.bots[i][key],f)]))
  }))};
}
