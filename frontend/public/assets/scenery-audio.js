import { audioSession } from './audio-session.js';

const KEY = 'forja.scene.music.muted';
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch {}

/** Reuse the page's music control or add a small floating toggle. */
function ensureButton() {
  const existing = document.querySelector('[data-scene-audio]');
  if (existing) return existing;
  if (!document.body) return null;
  const created = document.createElement('button');
  created.type = 'button';
  created.dataset.sceneAudio = '';
  created.className = 'scene-audio';
  Object.assign(created.style, { position: 'fixed', right: '1rem', bottom: '1rem', zIndex: '50' });
  document.body.append(created);
  return created;
}

export function mountSceneryAudio(scene) {
  const button = ensureButton();
  if (!button || !audioSession.supported()) return;
  const owner = Symbol(scene);
  button.hidden = false;
  let playing = false;
  let engaged = false;

  function label() {
    button.textContent = playing ? 'Silenciar música' : 'Poner música';
    button.setAttribute('aria-pressed', String(playing));
  }

  function stop() {
    if (!playing) return;
    playing = false;
    audioSession.stopScene(owner);
    label();
  }

  function play() {
    if (playing || muted) return;
    playing = true;
    label();
    audioSession.musicVolume(.5);
    void audioSession.scene(owner, scene);
  }

  function gesture(event) {
    if (event.target === button || button.contains(event.target)) return;
    engaged = true;
    void audioSession.unlock();
    if (!muted) play();
    removeGestures();
  }

  function removeGestures() {
    window.removeEventListener('pointerdown', gesture);
    window.removeEventListener('keydown', gesture);
  }

  button.addEventListener('click', () => {
    // Clicking while the track plays is an explicit mute; otherwise it resumes.
    muted = playing;
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch {}
    engaged = true;
    if (muted) stop();
    else { void audioSession.unlock(); play(); }
    label();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (engaged && !muted) play();
  });

  label();
  if (!muted) {
    window.addEventListener('pointerdown', gesture);
    window.addEventListener('keydown', gesture);
  }
}
