import { ForjaAudio, SCENES } from './forja-audio/1.4.0/forja-audio.mjs';

const hasWebAudio = () => typeof (globalThis.AudioContext || globalThis.webkitAudioContext) === 'function';
const engine = new ForjaAudio({ masterVolume: .65, musicVolume: .64, sfxVolume: .85, sampleRate: 24000, maxVoices: 12 });
let ready = false;
let disposed = false;
let level = .65;
let sceneOwner = null;
let requested = null;
let generation = 0;
let clip = null;
let recordingPresence;
const presets = { ...SCENES, hangar: { track: 'critical', loop: true, intensity: .19 },
  career: { track: 'academy', loop: true, intensity: .24 },
  equipment: { track: 'workshop', loop: true, intensity: .4 },
  championship: { track: 'arena', loop: true, intensity: .3 },
  online: { track: 'arena', loop: true, intensity: .3 },
  account: { track: 'main-theme', loop: true, intensity: .5 } };

function stopScene(owner) {
  if (owner === null || sceneOwner !== owner) return;
  generation++;
  sceneOwner = null;
  requested = null;
  if (clip) {
    clip.element.pause();
    clip.source?.disconnect();
    clip.gain?.disconnect();
    clip = null;
  }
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
  const preset = presets[name];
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

async function playContract(owner) {
  if (disposed) return false;
  recordingPresence ??= fetch('/assets/vendor/contract-recording.json').then(async response =>
    response.ok && (await response.json()).included === true).catch(() => false);
  const activation = unlock();
  stopScene(sceneOwner);
  sceneOwner = owner;
  requested = 'contract-recording';
  const request = ++generation;
  if (!await recordingPresence) {
    if (request === generation && !disposed) await scene(owner, 'contract');
    return false;
  }
  if (disposed || request !== generation) return false;
  const element = new Audio('/assets/pact-score.mp3');
  element.loop = true;
  element.volume = .5;
  const current = clip = { element };
  const readyPromise = activation;
  try {
    const context = engine.getAnalyser()?.context;
    if (context?.createMediaElementSource) {
      current.source = context.createMediaElementSource(element);
      current.gain = context.createGain();
      current.gain.gain.value = .73 * level;
      current.source.connect(current.gain).connect(context.destination);
      element.volume = 1;
    }
    await element.play();
    if (await readyPromise && clip === current) return true;
  } catch { /* The engine has a local score for the same scene. */ }
  if (clip === current) {
    stopScene(owner);
    void scene(owner, 'contract');
  }
  return false;
}

async function prepare(name) {
  if (!disposed && hasWebAudio()) {
    try { await engine.prepareMusic(presets[name].track); } catch { /* Scene entry can retry. */ }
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
  playContract,
  stopScene,
  effect,
  intensity(owner, value) { if (sceneOwner === owner) engine.setIntensity(value); },
  duck(owner, value) { if (sceneOwner === owner) engine.setDucking(value); },
  musicVolume(value) { if (!disposed) engine.setMusicVolume(value); },
  level(value) {
    if (disposed || value === level) return;
    level = value;
    engine.setMasterVolume(value);
    if (clip?.gain) clip.gain.gain.value = .73 * value;
  },
  diagnostics() { return engine.getDiagnostics(); },
};

globalThis.addEventListener?.('pagehide', event => {
  if (event.persisted) {
    if (ready) void engine.suspend().catch(() => {});
  } else {
    stopScene(sceneOwner);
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
