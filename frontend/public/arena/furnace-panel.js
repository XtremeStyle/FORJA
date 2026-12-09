import { FurnaceTrial } from './furnace-trial.js';

export const furnaceMarkup = `
  <div class="furnace" data-trial>
    <p class="furnace-rules">Manda cada relé al banco de Lucifer o al tuyo. Un relé caliente suma calor; si te quedas con uno frío, conservas el turno. Quien acumule más calor empezará el combate con el motor caliente.</p>
    <div class="furnace-readout">
      <div><span>Tu banco</span><strong data-heat="0">0 / 3</strong></div>
      <div><span>Lucifer</span><strong data-heat="1">0 / 3</strong></div>
    </div>
    <p class="furnace-reserve">En la revista <strong data-reserve></strong></p>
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

export function mountFurnace(root, finish) {
  const trial = new FurnaceTrial();
  const heat = [...root.querySelectorAll('[data-heat]')];
  const reserve = root.querySelector('[data-reserve]');
  const relay = root.querySelector('[data-relay]');
  const log = root.querySelector('[data-log]');
  const scan = root.querySelector('[data-scan]');
  const send = [...root.querySelectorAll('[data-route]')];
  const next = root.querySelector('[data-continue]');

  function render() {
    const state = trial.state;
    for (let index = 0; index < heat.length; index++) {
      heat[index].textContent = state.heat[index] + ' / 3';
    }
    reserve.textContent = state.hot + ' calientes · ' + state.cool + ' fríos';
    if (!state.outcome) relay.textContent = state.scanned
      ? 'Lectura del relé: ' + CHIPS[state.scanned] + '.'
      : 'Tu turno. Elige un banco.';
    else if (state.outcome === 'draw') relay.textContent = 'Empate. Los dos motores arrancarán en frío.';
    else relay.textContent = state.outcome === 'pilot'
      ? 'Lucifer empezará con el motor caliente.'
      : 'Tu motor empezará con calor acumulado. Supera la primera ronda sin abusar del turbo.';
    for (const button of send) button.hidden = !!state.outcome;
    scan.hidden = !!state.outcome;
    scan.disabled = !state.canScan;
    next.hidden = !state.outcome;
    log.replaceChildren(...state.moves.map(move => {
      const line = document.createElement('li');
      line.textContent = PILOTS[move.sender] + ' → ' + PILOTS[move.receiver] + ' · ' + CHIPS[move.chip];
      return line;
    }).reverse());
  }

  for (const button of send) {
    button.addEventListener('click', () => {
      if (!trial.route(button.dataset.route)) return;
      while (trial.rivalMove()) { /* The rival can retain the turn with a cold relay. */ }
      render();
      if (trial.outcome) next.focus();
    });
  }
  scan.addEventListener('click', () => {
    if (!trial.scan()) return;
    render();
    send[0].focus();
  });
  next.addEventListener('click', () => { if (trial.outcome) finish(trial.outcome); });
  render();
}
