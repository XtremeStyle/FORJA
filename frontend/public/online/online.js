import { MECHS, ARENAS } from '../legacy/data.js';
import { mountSceneryAudio } from '../assets/scenery-audio.js';
import { Renderer, arenaGeometry, robot, rgb } from '../legacy/render3d.js';

const get = id => document.getElementById(id);
const canvas = get('field');
const colors = [rgb(MECHS[0].color), rgb(MECHS[1].color)];
const directions = new Map([
  ['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD'],
  ...['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyF', 'KeyQ'].map(key => [key, key]),
]);
const keyboard = new Set();
const pointers = new Map();
let renderer;
let staticArena;
let drawFrame;
let previousDraw = 0;
let lastTelemetry = -1;
let seat;
let socket;
let timer;
let retryTimer;
let last;
let sequence;
let failures = 0;
let pendingJoin;
let suspended = false;

function message(text) {
  if (get('status').textContent !== text) get('status').textContent = text;
}

async function enter(action, body) {
  if (pendingJoin || suspended) return;
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 7000);
  pendingJoin = request;
  get('login').hidden = true;
  try {
    const response = await fetch('/api/duel/' + action, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Forja-Client': '1' },
      body: JSON.stringify(body),
      signal: request.signal,
    });
    if (request.signal.aborted) return;
    if (response.status === 401) {
      get('login').hidden = false;
      message('Inicia sesión para jugar online.');
      return;
    }
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      message(response.status === 404 && action === 'create'
        ? 'El duelo online requiere el servidor Spring de FORJA.'
        : error?.message ?? 'No se pudo abrir la sala.');
      return;
    }
    const joining = await response.json();
    if (request.signal.aborted || suspended) return;
    seat = joining;
    canvas.hidden = false;
    get('match').hidden = false;
    get('room-code').textContent = seat.code;
    get('pilot-one').textContent = seat.side === 0 ? 'Piloto 1 · tú' : 'Piloto 1';
    get('pilot-two').textContent = seat.side === 1 ? 'Piloto 2 · tú' : 'Piloto 2';
    failures = 0;
    connect();
  } catch {
    if (pendingJoin === request && !suspended) message('No se pudo conectar al servidor de juego.');
  } finally {
    clearTimeout(timeout);
    if (pendingJoin === request) pendingJoin = undefined;
  }
}

function disconnect() {
  clearTimeout(retryTimer);
  clearInterval(timer);
  const peer = socket;
  socket = undefined;
  peer?.close();
  resetInputs();
}

function connect() {
  if (!seat || suspended) return;
  disconnect();
  sequence = 0;
  last = null;
  lastTelemetry = -1;
  get('reconnect').hidden = true;
  const url = new URL('/api/duel/live', location.href);
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('room', seat.code);
  const peer = new WebSocket(url);
  socket = peer;
  message('Conectando a la sala…');
  peer.addEventListener('open', () => {
    if (peer !== socket) return;
    timer = setInterval(sendInput, 50);
  });
  peer.addEventListener('message', event => {
    if (peer !== socket) return;
    failures = 0;
    last = JSON.parse(event.data);
    showSnapshot(last);
  });
  peer.addEventListener('close', event => {
    if (peer !== socket || suspended) return;
    clearInterval(timer);
    resetInputs();
    if (last?.status === 'finished') return;
    get('reconnect').hidden = false;
    if (event.code === 1008 || ++failures > 5) {
      message('Conexión cerrada. Revisa tu sesión y el código de sala.');
      return;
    }
    message('Conexión interrumpida. Reconectando…');
    retryTimer = setTimeout(connect, Math.min(4000, 250 * 2 ** failures));
  });
}

function sendInput() {
  if (socket?.readyState !== WebSocket.OPEN || last?.status !== 'playing' || socket.bufferedAmount > 512) return;
  const held = new Set([...keyboard, ...pointers.values()]);
  socket.send(JSON.stringify({
    seq: sequence++,
    x: Number(held.has('KeyD')) - Number(held.has('KeyA')),
    z: Number(held.has('KeyS')) - Number(held.has('KeyW')),
    attack: held.has('KeyF'),
    boost: held.has('KeyQ'),
  }));
}

function showSnapshot(state) {
  let status = 'Espera a que ambos pilotos estén conectados.';
  if (state.status === 'playing') status = 'Duelo de exhibición en curso.';
  if (state.status === 'reconnecting') status = 'Duelo en pausa mientras vuelve el otro piloto.';
  if (state.status === 'finished') status = state.winner < 0 ? 'Empate.' : state.winner === seat.side ? 'Ganaste el duelo.' : 'El otro piloto ganó.';
  message(status);
  if (lastTelemetry !== state.tick || state.status !== 'playing') {
    const elapsed = state.tick - lastTelemetry;
    if (lastTelemetry < 0 || elapsed >= 4 || state.status !== 'playing') {
      lastTelemetry = state.tick;
      get('clock').textContent = String(state.seconds) + ' s';
      for (const [body, label] of [[state.first, 'metrics-one'], [state.second, 'metrics-two']]) {
        const detail = body ? `Vida ${body.health} · Energía ${body.energy} · Calor ${body.heat}` : 'Sin piloto';
        if (get(label).textContent !== detail) get(label).textContent = detail;
      }
    }
  }
  scheduleDraw();
}

function scheduleDraw() {
  if (drawFrame || suspended || document.hidden || !last || canvas.hidden) return;
  drawFrame = requestAnimationFrame(draw);
}

function draw(time) {
  drawFrame = null;
  if (time - previousDraw < 66) {
    scheduleDraw();
    return;
  }
  const state = last;
  if (!state || suspended || document.hidden) return;
  previousDraw = time;
  try {
    if (!renderer) {
      renderer = new Renderer(canvas);
      renderer.reset();
      arenaGeometry(renderer, ARENAS[0]);
      staticArena = { opaque: renderer.opaque, transparent: renderer.transparent };
    }
    renderer.reset();
    for (const [shape, geometry] of Object.entries(staticArena.opaque)) renderer.opaque[shape] = geometry.slice();
    renderer.transparent = staticArena.transparent.slice();
    for (const [index, body] of [state.first, state.second].entries()) {
      if (!body) continue;
      robot(renderer, {
        m: MECHS[index], x: body.x, y: 0, z: body.z, face: body.angle, wheel: state.tick / 4,
        color: colors[index], team: index ? [1, .27, .18] : [.12, .9, .95],
        spinAngle: state.tick / 3, active: Number(body.attacking),
      }, state.tick / 20);
    }
    renderer.frame([{ eye: [0, 18, 15], at: [0, 0, 0], fov: .78 }], [.04, .055, .075], ARENAS[0].accent, .55);
  } catch {
    canvas.hidden = true;
  }
}

function resetInputs() {
  keyboard.clear();
  pointers.clear();
  get('controls').querySelectorAll('[data-held]').forEach(button => button.removeAttribute('data-held'));
}

for (const [event, active] of [['keydown', true], ['keyup', false]]) {
  window.addEventListener(event, e => {
    const key = directions.get(e.code);
    if (!key || (active && (e.target instanceof HTMLInputElement || get('match').hidden))) return;
    if (!get('match').hidden && !(e.target instanceof HTMLInputElement)) e.preventDefault();
    if (active) keyboard.add(key);
    else keyboard.delete(key);
  });
}

for (const button of get('controls').querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.key);
    button.setAttribute('data-held', '');
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, e => {
      pointers.delete(e.pointerId);
      if (![...pointers.values()].includes(button.dataset.key)) button.removeAttribute('data-held');
    });
  }
}

get('create').onclick = () => enter('create', {});
get('join').onsubmit = event => {
  event.preventDefault();
  void enter('join', { code: get('code').value });
};
get('reconnect').onclick = () => { failures = 0; connect(); };
window.addEventListener('blur', resetInputs);
document.addEventListener('visibilitychange', () => { resetInputs(); scheduleDraw(); });
window.addEventListener('pagehide', () => {
  suspended = true;
  pendingJoin?.abort();
  pendingJoin = undefined;
  disconnect();
  cancelAnimationFrame(drawFrame);
  drawFrame = undefined;
  previousDraw = 0;
  renderer?.dispose();
  renderer = undefined;
  staticArena = undefined;
  delete canvas.dataset.renderer;
});

window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  suspended = false;
  if (seat && last?.status !== 'finished') {
    failures = 0;
    connect();
  } else {
    scheduleDraw();
  }
});

mountSceneryAudio('online');
