import { loadPortalAudio } from './portal-audio.js';

/** The opening is an enhancement, not a loading screen or an authentication gate. */
export const INTRO_DURATION_MS = 2700;
const DOOR_CUE_MS = 1480;
const KEY = 'forja.opening.v3';
let playedInDocument = false;

export function shouldPlayIntro({ seen, reducedMotion, supported, visible }) {
  return !seen && !reducedMotion && supported && visible;
}

function hasPlayed() {
  try { return playedInDocument || sessionStorage.getItem(KEY) === '1'; }
  catch { return playedInDocument; }
}
function remember() {
  playedInDocument = true;
  try { sessionStorage.setItem(KEY, '1'); } catch { /* Private browsing: memory fallback. */ }
}

function addSparks(dialog) {
  // 24 short-lived composited streaks; no canvas, textures, timers or random loop.
  const edges = dialog.querySelectorAll('.opening-panel');
  edges.forEach((edge, side) => {
    const holder = document.createElement('div'); holder.className = 'opening-sparks'; holder.setAttribute('aria-hidden','true');
    for (let i = 0; i < 12; i++) {
      const spark = document.createElement('i');
      const sign = side ? -1 : 1;
      spark.style.setProperty('--y', `${8 + (i * 37 % 83)}%`);
      spark.style.setProperty('--dx', `${sign * (20 + (i * 29 % 112))}px`);
      spark.style.setProperty('--dy', `${(i * 41 % 110) - 35}px`);
      spark.style.setProperty('--rot', `${sign * (14 + i * 13 % 125)}deg`);
      spark.style.setProperty('--delay', `${1510 + i * 46}ms`);
      spark.style.setProperty('--life', `${280 + i * 23 % 220}ms`);
      spark.style.setProperty('--len', `${5 + i * 7 % 15}px`);
      holder.append(spark);
    }
    edge.append(holder);
  });
}

export function mountIntro(root, { autoplay = true } = {}) {
  const dialog = root.querySelector('#forja-opening');
  const replay = root.querySelector('#replay-opening');
  if (!dialog || !replay) return () => {};
  const skip = dialog.querySelector('[data-intro-skip]');
  const audioPending = loadPortalAudio();
  let session, activeCue = 0, startedAt = 0, audible = false;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer = 0;
  let cueTimer = 0;
  let active = false;
  let previousFocus = null;
  let priorOverflow = '';
  let priorScrollBehavior = '';

  function finish(restore = true) {
    if (!active) return;
    active = false;
    clearTimeout(timer);
    clearTimeout(cueTimer);
    cueTimer = 0;
    activeCue++; audible = false;
    root.dispatchEvent(new Event('forja-opening-end'));
    dialog.querySelectorAll('.opening-sparks').forEach(node => node.remove());
    dialog.classList.remove('opening-active');
    if (dialog.open) dialog.close();
    document.documentElement.style.overflow = priorOverflow;
    document.documentElement.style.scrollBehavior = priorScrollBehavior;
    if (restore && previousFocus instanceof HTMLElement && previousFocus.isConnected && previousFocus !== document.body) {
      previousFocus.focus({ preventScroll: true });
    }
  }
  function start(force = false) {
    if (active || !shouldPlayIntro({ seen: !force && hasPlayed(), reducedMotion: motion.matches,
      supported: typeof dialog.showModal === 'function', visible: !document.hidden })) return false;
    previousFocus = document.activeElement;
    priorOverflow = document.documentElement.style.overflow;
    priorScrollBehavior = document.documentElement.style.scrollBehavior;
    try { dialog.showModal(); } catch { return false; }
    active = true; startedAt = performance.now();
    addSparks(dialog);
    remember();
    root.dispatchEvent(new Event('forja-opening-start'));
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.scrollBehavior = 'auto';
    dialog.classList.add('opening-active');
    skip?.focus({ preventScroll: true });
    timer = window.setTimeout(() => finish(), INTRO_DURATION_MS);
    void enableSound();
    return true;
  }
  async function enableSound() {
    const cue = activeCue;
    const audio = session ?? await audioPending;
    if (!audio || !active || cue !== activeCue || audible) return;
    session = audio;
    if (!await audio.unlock() || !active || cue !== activeCue || audible) return;
    if (cueTimer || performance.now() - startedAt >= INTRO_DURATION_MS - 500) return;
    cueTimer = window.setTimeout(() => {
      cueTimer = 0;
      try { if (localStorage.getItem('forja.menu.mute') === '1') return; } catch {}
      if (active && cue === activeCue) audible = audio.effect('door', { volume: .72, rate: 1.1 });
    }, Math.max(0, DOOR_CUE_MS - (performance.now() - startedAt)));

  }
  const onSkip = () => finish();
  const onReplay = () => { start(true); };
  const onGesture = () => { if (active && !audible) void enableSound(); };
  const onCancel = event => { event.preventDefault(); finish(); };
  const onClose = () => { if (!dialog.open) finish(); };
  const onVisibility = () => { if (document.hidden) finish(false); };
  const onMotion = event => { replay.hidden = event.matches; if (event.matches) finish(); };
  const onPageHide = () => finish(false);
  skip?.addEventListener('click', onSkip);
  replay.addEventListener('click', onReplay);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onClose);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pointerdown', onGesture, true);
  window.addEventListener('click', onGesture, true);
  window.addEventListener('keydown', onGesture, true);
  motion.addEventListener?.('change', onMotion);
  replay.hidden = motion.matches || typeof dialog.showModal !== 'function';
  if (autoplay && !window.location.hash) start();
  return () => {
    finish(false);
    skip?.removeEventListener('click', onSkip);
    replay.removeEventListener('click', onReplay);
    dialog.removeEventListener('cancel', onCancel);
    dialog.removeEventListener('close', onClose);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pointerdown', onGesture, true);
    window.removeEventListener('click', onGesture, true);
    window.removeEventListener('keydown', onGesture, true);
    motion.removeEventListener?.('change', onMotion);
  };
}
