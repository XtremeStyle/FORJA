import { ForjaAudio, SCENES } from './forja-audio/1.4.0/forja-audio.mjs';

const hasWebAudio = () => typeof (globalThis.AudioContext || globalThis.webkitAudioContext) === 'function';
const engine = new ForjaAudio({ masterVolume: .65, musicVolume: .64, sfxVolume: .85, sampleRate: 24000, maxVoices: 12 });
let ready = false;
let disposed = false;
let level = .65;
let sceneOwner = null;
let requested = null;
let generation = 0;

function stopScene(owner) {
  if (owner === null || sceneOwner !== owner) return;
  generation++;
  sceneOwner = null;
  requested = null;
  engine.endCombat();
  engine.stopMusic();
}

async function unlock() {
  if (disposed || !hasWebAudio()) return false;
  try {
    await engine.initialize();
    ready = !disposed;
    return ready;
  } catch {
    return false;
  }
}

async function scene(owner, name, { combat = false } = {}) {
  if (disposed || (sceneOwner === owner && requested === name)) return;
  stopScene(sceneOwner);
  sceneOwner = owner;
  requested = name;
  const current = ++generation;
  const preset = SCENES[name];
  try {
    if (!await unlock() || current !== generation) return;
    if (combat) engine.preloadEffects();
    await engine.prepareMusic(preset.track);
    if (current !== generation) return;
    if (combat) engine.beginCombat({ tracks: [preset.track] });
    await engine.playMusic(preset.track, { ...preset, fade: .24 });
  } catch {
    if (current === generation) stopScene(owner);
  }
}

async function prepare(name) {
  if (!disposed && hasWebAudio()) {
    try { await engine.prepareMusic(SCENES[name].track); } catch { /* Scene entry can retry. */ }
  }
}

function effect(id, options) {
  if (!ready) return false;
  try { return engine.playSFX(id, options); } catch { return false; }
}

export const audioSession = {
  supported: hasWebAudio,
  unlock,
  scene,
  prepare,
  stopScene,
  effect,
  intensity(owner, value) { if (sceneOwner === owner) engine.setIntensity(value); },
  duck(owner, value) { if (sceneOwner === owner) engine.setDucking(value); },
  musicVolume(value) { if (!disposed) engine.setMusicVolume(value); },
  level(value) {
    if (disposed || value === level) return;
    level = value;
    engine.setMasterVolume(value);
  },
  diagnostics() { return engine.getDiagnostics(); },
};

globalThis.addEventListener?.('pagehide', event => {
  if (event.persisted) {
    if (ready) void engine.suspend().catch(() => {});
  } else {
    generation++;
    sceneOwner = null;
    requested = null;
    ready = false;
    disposed = true;
    void engine.dispose().catch(() => {});
  }
});
globalThis.addEventListener?.('pageshow', event => {
  if (event.persisted && ready) void unlock();
});
