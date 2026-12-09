/** The opening is an enhancement, not a loading screen or an authentication gate. */
export const INTRO_DURATION_MS = 2700;
const KEY = 'forja.opening.v2';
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

/** Original, bounded PCM foley. No network, autoplay bypass or persistent audio loop. */
export function synthesizeOpening(rate = 24000) {
  if (!Number.isInteger(rate) || rate < 16000 || rate > 48000) throw new RangeError('Unsupported opening sample rate');
  const n = Math.round(rate * INTRO_DURATION_MS / 1000);
  const samples = new Float32Array(n);
  const tau = Math.PI * 2;
  let seed = 92317, low = 0, mid = 0, high = 0;
  const coefficient = hz => 1 - Math.exp(-tau * hz / rate);
  const aLow = coefficient(130), aMid = coefficient(1050), aHigh = coefficient(4700);
  // Inharmonic, quickly damped modes evoke steel instead of an electronic chord.
  const events = [
    { at: .19, amp: .12, decay: 27, modes: [116, 311, 773, 1789] },
    { at: 1.54, amp: .22, decay: 39, modes: [132, 387, 961, 2227] },
    { at: 1.68, amp: .13, decay: 50, modes: [215, 649, 1621, 3173] },
    { at: 1.81, amp: .09, decay: 45, modes: [354, 901, 2131, 4051] },
    { at: 2.12, amp: .035, decay: 48, modes: [471, 1249, 2671] },
    { at: 2.48, amp: .16, decay: 39, modes: [88, 229, 637, 1481] },
    // A slightly playful, tiny two-part latch 'tink': a wink, not a cartoon jingle.
    { at: 2.57, amp: .060, decay: 65, modes: [1243, 2393, 3889] },
    { at: 2.61, amp: .042, decay: 74, modes: [1877, 3079, 4421] }
  ];
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const ease = x => { x = clamp01(x); return x*x*(3-2*x); };
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    low += aLow * (noise - low); mid += aMid * (noise - mid); high += aHigh * (noise - high);
    const rail = mid - low, grit = high - mid;
    const p = clamp01((t - 1.79) / .79);
    const movement = ease(p / .16) * ease((1 - p) / .20);
    const rolling = .68 + .16 * Math.sin(tau * (12*t + 2*t*t)) + .09 * Math.sin(tau * 31*t);
    // Filtered rolling contact, small irregular friction, and restrained low body resonance.
    let value = movement * (.45 * rail * rolling + .17 * grit + .13 * low);
    value += movement * .035 * Math.sin(tau * (48*t + 1.8*t*t));
    // Very quiet brand air, no sustained buzzy tone.
    value += .045 * low * ease(t/.25) * ease((1.4-t)/.45);
    for (const e of events) {
      const d = t - e.at;
      if (d < 0 || d > .29) continue;
      const attack = Math.min(1, d * 900);
      const ring = e.modes.reduce((v,f,j) => v + Math.sin(tau*f*d)*Math.exp(-d*(e.decay+j*10))/(1+j*.85),0);
      value += e.amp * attack * ring + e.amp * .55 * noise * Math.exp(-d*180)*attack;
    }
    // A brief, low-volume guide squeak with a falling pitch just before the stop.
    const q = (t - 2.35) / .115;
    if (q > 0 && q < 1) {
      const d = t - 2.35;
      value += .018 * Math.sin(Math.PI*q)**2 * (Math.sin(tau*(1470*d-1800*d*d)) + .23*grit);
    }
    const fade = Math.min(1, t/.018, (INTRO_DURATION_MS/1000-t)/.055);
    samples[i] = Math.tanh(value * 1.4) * Math.max(0,fade) * .85;
  }
  return samples;
}

function createOpeningAudio() {
  let ctx = null, source = null, generation = 0;
  function stop() {
    generation++;
    try { source?.stop(); } catch { /* already ended */ }
    source?.disconnect(); source = null;
    if (ctx) { const old = ctx; ctx = null; old.close().catch(() => {}); }
  }
  async function play(elapsedMs = 0) {
    stop(); const current = generation;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || elapsedMs >= INTRO_DURATION_MS - 150) return false;
    try {
      ctx = new Ctx(); const local = ctx;
      await local.resume();
      if (current !== generation || ctx !== local) return false;
      const samples = synthesizeOpening(24000);
      const buffer = local.createBuffer(1, samples.length, 24000);
      buffer.copyToChannel(samples, 0);
      source = local.createBufferSource(); source.buffer = buffer; source.connect(local.destination);
      source.start(0, Math.max(0, elapsedMs / 1000));
      return true;
    } catch { if (current === generation) stop(); return false; }
  }
  return { play, stop };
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
  const sound = dialog.querySelector('[data-intro-sound]');
  const audio = createOpeningAudio();
  let startedAt = 0, audible = false, audioRequest = 0;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer = 0;
  let active = false;
  let previousFocus = null;
  let priorOverflow = '';
  let priorScrollBehavior = '';

  function finish(restore = true) {
    if (!active) return;
    active = false;
    clearTimeout(timer);
    audioRequest++; audio.stop(); audible = false;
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
    updateSound();
    remember();
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.scrollBehavior = 'auto';
    dialog.classList.add('opening-active');
    skip?.focus({ preventScroll: true });
    timer = window.setTimeout(() => finish(), INTRO_DURATION_MS);
    return true;
  }
  function updateSound() {
    if (!sound) return;
    sound.setAttribute('aria-pressed', String(audible));
    sound.textContent = audible ? 'Silenciar' : 'Activar sonido';
  }
  async function enableSound() {
    const request = ++audioRequest;
    const ok = await audio.play(performance.now() - startedAt);
    if (active && request === audioRequest) { audible = ok; updateSound(); }
  }
  const onSound = () => { if (!active) return; if (audible) { audioRequest++; audio.stop(); audible = false; updateSound(); } else enableSound(); };
  const onSkip = () => finish();
  const onReplay = () => { if (start(true)) enableSound(); };
  const onCancel = event => { event.preventDefault(); finish(); };
  const onClose = () => { if (!dialog.open) finish(); };
  const onVisibility = () => { if (document.hidden) finish(false); };
  const onMotion = event => { replay.hidden = event.matches; if (event.matches) finish(); };
  const onPageHide = () => finish(false);
  skip?.addEventListener('click', onSkip);
  sound?.addEventListener('click', onSound);
  if (sound) sound.hidden = !(window.AudioContext || window.webkitAudioContext);
  replay.addEventListener('click', onReplay);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onClose);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onPageHide);
  motion.addEventListener?.('change', onMotion);
  replay.hidden = motion.matches || typeof dialog.showModal !== 'function';
  if (autoplay && !window.location.hash) start();
  return () => {
    finish(false);
    skip?.removeEventListener('click', onSkip);
    sound?.removeEventListener('click', onSound);
    replay.removeEventListener('click', onReplay);
    dialog.removeEventListener('cancel', onCancel);
    dialog.removeEventListener('close', onClose);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onPageHide);
    motion.removeEventListener?.('change', onMotion);
  };
}
