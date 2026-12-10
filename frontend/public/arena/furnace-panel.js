import { FurnaceTrial } from './furnace-trial.js';

export const furnaceMarkup = `
  <div class="furnace" data-trial>
    <div class="furnace-table" aria-hidden="true"><span>IX</span><i data-furnace-core></i><span>F·09</span></div>
    <p class="furnace-rules">Hay tres sellos calientes y tres fríos. Cada sello caliente suma calor al banco que lo recibe. Si envías uno frío a tu propio banco, conservas el turno. Puedes leer el siguiente sello una vez. El banco con más calor llega en desventaja a la Arena.</p>
    <div class="furnace-readout">
      <div><span>Tu banco</span><strong data-heat="0">0 / 3</strong></div>
      <div><span>Lucifer</span><strong data-heat="1">0 / 3</strong></div>
    </div>
    <p class="furnace-reserve">En el carrusel <strong data-reserve></strong></p>
    <p data-relay aria-live="polite">Tu turno.</p>
    <div class="furnace-actions">
      <button type="button" class="primary" data-route="rival">Al banco de Lucifer</button>
      <button type="button" class="ghost" data-route="self">A mi banco</button>
      <button type="button" class="ghost" data-scan>Leer un relé</button>
      <button type="button" class="primary" data-continue hidden>Entrar al combate <span>→</span></button>
    </div>
    <ol class="furnace-log" aria-label="Últimas jugadas" data-log></ol>
  </div>
`;

const PILOTS = ['Tú', 'Lucifer'];
const CHIPS = { hot: 'caliente', cool: 'frío' };

export function mountFurnace(root, finish, cue = () => {}) {
  const trial = new FurnaceTrial();
  const heat = [...root.querySelectorAll('[data-heat]')];
  const reserve = root.querySelector('[data-reserve]');
  const relay = root.querySelector('[data-relay]');
  const log = root.querySelector('[data-log]');
  const scan = root.querySelector('[data-scan]');
  const send = [...root.querySelectorAll('[data-route]')];
  const next = root.querySelector('[data-continue]');

  let timer;
  let destroyed = false;
  let effect;

  function render() {
    const state = trial.state;
    for (let index = 0; index < heat.length; index++) {
      heat[index].textContent = state.heat[index] + ' / 3';
    }
    reserve.textContent = state.hot + ' calientes · ' + state.cool + ' fríos';
    if (!state.outcome) relay.textContent = state.scanned
      ? 'Lectura del relé: ' + CHIPS[state.scanned] + '.'
      : state.turn === 0 ? 'Tu turno. Elige un banco.' : 'Lucifer decide dónde va el sello…';
    else if (state.outcome === 'draw') relay.textContent = 'Empate. Los dos motores arrancarán en frío.';
    else relay.textContent = state.outcome === 'pilot'
      ? 'Lucifer empezará con el motor caliente.'
      : 'Tu motor empezará con calor acumulado. Supera la primera ronda sin abusar del turbo.';
    for (const button of send) button.hidden = !!state.outcome;
    scan.hidden = !!state.outcome;
    for (const button of send) button.disabled = state.turn !== 0;
    scan.disabled = !state.canScan;
    next.hidden = !state.outcome;
    const latest = state.moves.at(-1);
    if (latest) root.dataset.lastChip = latest.chip;
    log.replaceChildren(...state.moves.map(move => {
      const line = document.createElement('li');
      line.textContent = PILOTS[move.sender] + ' → ' + PILOTS[move.receiver] + ' · ' + CHIPS[move.chip];
      return line;
    }).reverse());
  }

  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 510;
  function advance() {
    if (destroyed) return;
    render();
    const chip = trial.state.moves.at(-1)?.chip;
    cue(chip === 'hot' ? 'energy-release' : 'ui-confirm', .68);
    effect?.cancel();
    if (delay) effect = root.querySelector('[data-furnace-core]').animate(
      [{ transform: 'rotate(-35deg) scale(.87)', opacity: .4 }, { transform: 'rotate(0) scale(1)', opacity: 1 }],
      { duration: 410, easing: 'cubic-bezier(.19,1,.22,1)' },
    );
    if (trial.outcome) next.focus();
    else if (trial.state.turn === 1) {
      timer = setTimeout(() => { if (trial.rivalMove()) advance(); }, delay);
    } else send[0].focus();
  }

  for (const button of send) {
    button.addEventListener('click', () => {
      if (!trial.route(button.dataset.route)) return;
      advance();
    });
  }
  scan.addEventListener('click', () => {
    if (!trial.scan()) return;
    cue('scanner', .68);
    render();
    send[0].focus();
  });
  next.addEventListener('click', () => { if (trial.outcome) finish(trial.outcome); });
  render();
  return () => {
    destroyed = true;
    clearTimeout(timer);
    effect?.cancel();
  };
}
