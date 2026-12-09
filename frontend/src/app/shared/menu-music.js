import { loadPortalAudio } from './portal-audio.js';

const KEY = 'forja.menu.mute';
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch {}

export function mountMenuMusic(root) {
  const button = root.querySelector('[data-menu-mute]');
  if (!button) return () => {};
  button.hidden = !(window.AudioContext || window.webkitAudioContext);
  const events = new AbortController();
  const owner = Symbol('menu');
  const listen = { signal: events.signal };
  let opening = !!root.querySelector('#forja-opening[open]');
  let session;
  let wanted = false;

  function update() {
    button.textContent = muted ? 'Activar música' : 'Silenciar música';
    button.setAttribute('aria-pressed', String(muted));
    if (!session) return;
    const audible = !muted && !opening && !document.hidden;
    if (audible && !wanted) {
      wanted = true;
      session.level(.64);
      session.musicVolume(.55);
      void session.scene(owner, 'menu');
    } else if (!audible && wanted) {
      wanted = false;
      session.stopScene(owner);
    }
  }

  function gesture() {
    if (!muted) void session?.unlock();
    update();
  }

  window.addEventListener('pointerdown', gesture, listen);
  window.addEventListener('click', gesture, listen);
  window.addEventListener('keydown', gesture, listen);
  document.addEventListener('visibilitychange', update, listen);
  root.addEventListener('forja-opening-start', () => { opening = true; update(); }, listen);
  root.addEventListener('forja-opening-end', () => { opening = false; update(); }, listen);
  button.addEventListener('click', () => {
    muted = !muted;
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch {}
    gesture();
  }, listen);
  update();
  void loadPortalAudio().then(audio => {
    if (events.signal.aborted) return;
    session = audio;
    if (opening && !muted) void session?.prepare('menu');
    update();
  });
  return () => {
    events.abort();
    session?.stopScene(owner);
  };
}
