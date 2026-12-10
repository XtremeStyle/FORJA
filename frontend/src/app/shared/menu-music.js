import { loadPortalAudio } from './portal-audio.js';

const KEY = 'forja.menu.mute';
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch {}

export function mountMenuMusic(root) {
  const events = new AbortController();
  const listen = { signal: events.signal };
  const supported = Boolean(window.AudioContext || window.webkitAudioContext);
  if (!supported) return () => {};
  const owner = Symbol('menu');
  let session;
  let wanted = false;

  function update() {
    for (const button of root.querySelectorAll('[data-menu-mute]')) {
      const label = muted ? 'Activar música' : 'Silenciar música';
      if (button.textContent !== label) button.textContent = label;
      button.hidden = false;
      button.setAttribute('aria-pressed', String(muted));
    }
    if (!session) return;
    const audible = !muted && !document.hidden &&
      root.querySelector('[data-portal-scene="landing"], [data-portal-scene="hub"], [data-portal-scene="access"]') &&
      !root.querySelector('#forja-opening[open]');
    if (Boolean(audible) === wanted) return;
    wanted = Boolean(audible);
    if (!wanted) {
      session.stopScene(owner);
      return;
    }
    session.level(.64);
    session.musicVolume(.55);
    void session.scene(owner, 'menu');
  }

  function gesture() {
    if (!muted) void session?.unlock();
    update();
  }

  for (const event of ['pointerdown', 'click', 'keydown']) window.addEventListener(event, gesture, listen);
  document.addEventListener('visibilitychange', update, listen);
  root.addEventListener('forja-opening-start', update, listen);
  root.addEventListener('forja-opening-end', update, listen);
  root.addEventListener('click', event => {
    if (!event.target.closest?.('[data-menu-mute]')) return;
    muted = !muted;
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch {}
    gesture();
  }, listen);
  // Portal routes replace their own DOM while the audio owner stays mounted.
  // Coalesce bursts of mutations into one frame to avoid layout work per node.
  let scheduled = false;
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; update(); });
  }
  const observer = new MutationObserver(scheduleUpdate);
  observer.observe(root, { childList: true, subtree: true });
  update();
  void loadPortalAudio().then(audio => {
    if (events.signal.aborted) return;
    session = audio;
    // Warm the menu score while the visitor reads or types; rendering is off-thread-safe
    // and needs no gesture, so the track is ready when the first click unlocks output.
    if (!muted) void session?.prepare('menu');
    update();
  });
  return () => {
    events.abort();
    observer.disconnect();
    session?.stopScene(owner);
  };
}
