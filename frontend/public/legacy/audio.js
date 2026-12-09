import { audioSession } from '../assets/audio-session.js';

export const SOUND_CUES = Object.freeze({
 hit: 'robot-impact',
 heavy: 'critical-impact',
 action: 'servo',
 atlas: 'uppercut',
 lynx: 'motor-start',
 volt: 'ricochet',
 specter: 'hydraulics',
 kestrel: 'armor-hit',
 'cannon-launch': 'energy-release',
 'missile-launch': 'dash',
 gavilan: 'landing',
 harrier: 'charge',
 bulldozer: 'slam',
 brasa: 'armor-hit',
 cefiro: 'blocked',
 sombra: 'shield-break',
 recover: 'hydraulics',
 win: 'ui-confirm',
 repair: 'repair',
 shield: 'unlock',
 charge: 'charge',
 nitro: 'energy-release',
 coolant: 'motor-stop',
 capacitor: 'charge',
 combo: 'combo-impact',
 tick: 'countdown',
 go: 'round-start',
 critical: 'low-health',
 turbo: 'dash',
 overheat: 'overheat',
});

const ARRANGEMENTS = ['Ronda', 'Presión', 'Sobrecarga'];
const CUE_GAIN = Object.freeze({
 hit: .34, heavy: .42, combo: .32, critical: .3, overheat: .35,
 'cannon-launch': .46, 'missile-launch': .43, turbo: .36,
 tick: .52, go: .6, win: .49,
});
const PLAY_PHASES = new Set(['countdown', 'active', 'between']);
const clamp = value => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

export function combatArrangement(previous, pressure) {
 if (previous === 2 && pressure >= .62) return 2;
 if (pressure >= .75) return 2;
 if (previous >= 1 && pressure >= .28) return 1;
 return pressure >= .41 ? 1 : 0;
}

export class AudioFX {
 constructor({ volume = .65, ambience = true, music = true, style = 'arena', session = audioSession } = {}) {
  this.session = session;
  this.owner = Symbol('match');
  this.volume = volume;
  this.ambience = ambience;
  this.music = music;
  this.track = style === 'training' ? 'academy' : style === 'boss' ? 'boss' : 'arena';
  this.enabled = true;
  this.paused = false;
  this.narrating = false;
  this.closed = false;
  this.playing = false;
  this.phase = 'idle';
  this.tier = 0;
  this.intensity = -1;
  this.lastMotor = 0;
  this.resultTrack = null;
  this.lastCues = new Map();
 }

 start() {
  if (!this.enabled || this.closed) return false;
  void this.session.unlock();
  return true;
 }

 setPaused(value) {
  this.paused = value;
  if (value) this.stopTrack();
 }

 stopTrack() {
  if (!this.playing) return;
  this.session.stopScene(this.owner);
  this.playing = false;
  this.intensity = -1;
 }

 setNarrating(value) {
  this.narrating = value;
  this.session.duck(this.owner, value ? .32 : 1);
 }

 play(kind, { pan = 0, volume = .85, rate = 1 } = {}) {
  const cue = SOUND_CUES[kind];
  if (!cue || !this.enabled || this.paused || this.closed || this.volume <= 0) return false;
  const now = performance.now();
  if (now - (this.lastCues.get(cue) ?? -Infinity) < 85) return false;
  if (!this.session.effect(cue, { pan, volume: volume * (CUE_GAIN[kind] ?? .5), rate })) return false;
  this.lastCues.set(cue, now);
  return true;
 }

 setDrive(speed, charge) {
  if (!this.ambience || speed + charge < .54) return;
  const now = performance.now();
  if (now - this.lastMotor < 460) return;
  this.lastMotor = now;
  this.play('recover', { volume: .11 + clamp(speed) * .07, rate: .72 + clamp(speed) * .44 });
 }

 get arrangement() { return this.phase === 'active' && this.playing ? ARRANGEMENTS[this.tier] : ''; }

 setScene(phase, motion = 0, pressure = 0) {
  if (this.closed || this.resultTrack) return;
  this.phase = phase;
  if (!this.enabled || !this.music || this.volume <= 0 || this.paused || !PLAY_PHASES.has(phase)) {
   this.stopTrack();
   return;
  }

  if (!this.playing) {
   this.playing = true;
   this.session.musicVolume(.7);
   void this.session.scene(this.owner, this.track, { combat: true });
   this.setNarrating(this.narrating);
  }
  this.session.level(this.volume);
  this.tier = phase === 'active' ? combatArrangement(this.tier, pressure) : 0;
  const intensity = (phase === 'active' ? [.31, .65, .95][this.tier] : .22) + clamp(motion) * .04;
  if (Math.abs(intensity - this.intensity) < .025) return;
  this.intensity = intensity;
  this.session.intensity(this.owner, intensity);
 }

 result(winner) {
  this.stopTrack();
  if (winner < 0 || !this.enabled || this.volume <= 0) return;
  if (!this.music) {
   this.session.effect(winner === 0 ? 'victory-sting' : 'defeat-sting', { volume: .48 });
   return;
  }
  this.resultTrack = winner === 0 ? 'victory' : 'defeat';
  this.playing = true;
  void this.session.scene(this.owner, this.resultTrack);
  this.setNarrating(this.narrating);
 }

 dispose() {
  this.closed = true;
  this.stopTrack();
 }
}
