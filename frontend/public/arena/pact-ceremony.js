export const ceremonyMarkup = `
  <article class="pact-paper" data-ceremony tabindex="0" aria-labelledby="contract-title">
    <p class="pact-inventory">Fundición IX <span>Archivo F-09</span></p>
    <h3 id="contract-title">Contrato de<br>reencarnación</h3>
    <p class="pact-story">Al conectar la caja negra del F-09 a tu cabina, devolviste corriente a Lucifer. Ahora ocupa un chasis y reclama el derecho a salir de la Fundición. Tu indicativo figura como testigo y rival.</p>
    <blockquote>«Si vas a sacarme de aquí, ven a buscarme a la pista».</blockquote>
    <div class="pact-signatures">
      <fieldset class="pact-sign-line">
        <legend>Firma del piloto</legend>
        <canvas data-signature width="640" height="144" aria-label="Zona de firma a mano"></canvas>
        <div class="pact-sign-input">
          <input data-signature-text type="text" aria-label="Indicativo de firma" maxlength="32" autocomplete="off" placeholder="O escribe tu indicativo">
          <button type="button" data-clear aria-label="Borrar firma">Borrar</button>
        </div>
      </fieldset>
      <div class="pact-imprint" aria-hidden="true">
        <span class="pact-emblem">Ⅸ</span>
        <span class="wax-seal-mark" hidden>Ⅸ</span>
        <span>Sello de la Fundición</span>
      </div>
    </div>
    <p class="pact-help" data-pact-status role="status">Dibuja tu firma o escribe tu indicativo para habilitar el sello.</p>
  </article>
  <div class="pact-actions">
    <button type="button" class="primary" data-stamp disabled>Sellar y entrar al combate <span aria-hidden="true">→</span></button>
    <button type="button" class="ghost" data-command="pact-decline">Disputar el cierre oficial</button>
  </div>
`;

export function mountCeremony(root, finish, cue) {
  const canvas = root.querySelector('[data-signature]');
  const context = canvas.getContext('2d');
  const text = root.querySelector('[data-signature-text]');
  const stamp = root.querySelector('[data-stamp]');
  const clear = root.querySelector('[data-clear]');
  const status = root.querySelector('[data-pact-status]');
  const mark = root.querySelector('.wax-seal-mark');
  let pointer = null;
  let drawn = false;
  let sealed = false;
  let timer;

  function update() {
    const ready = drawn || Boolean(text.value.trim());
    stamp.disabled = !ready;
    status.textContent = ready ? 'Firma lista para sellar.' : 'Dibuja tu firma o escribe tu indicativo para habilitar el sello.';
  }

  function point(event) {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) * canvas.width / box.width, (event.clientY - box.top) * canvas.height / box.height];
  }

  if (context) {
    context.strokeStyle = '#39251e';
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    canvas.addEventListener('pointerdown', event => {
      if (sealed || pointer !== null || event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      pointer = event.pointerId;
      context.beginPath();
      context.moveTo(...point(event));
    });
    canvas.addEventListener('pointermove', event => {
      if (sealed || pointer !== event.pointerId) return;
      context.lineTo(...point(event));
      context.stroke();
      if (!drawn) {
        drawn = true;
        text.value = '';
        update();
      }
    });
    canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  }

  text.addEventListener('input', () => {
    if (drawn) context.clearRect(0, 0, canvas.width, canvas.height);
    drawn = false;
    update();
  });
  clear.addEventListener('click', () => {
    context?.clearRect(0, 0, canvas.width, canvas.height);
    pointer = null;
    drawn = false;
    text.value = '';
    update();
    text.focus();
  });
  stamp.addEventListener('click', () => {
    if (stamp.disabled || sealed) return;
    sealed = true;
    stamp.disabled = true;
    text.readOnly = true;
    clear.disabled = true;
    root.querySelector('[data-ceremony]').classList.add('is-sealed');
    status.textContent = 'Contrato sellado. Lucifer te espera en la pista.';
    mark.hidden = false;
    cue('contract-stamp', .72);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduce-motion');
    timer = setTimeout(finish, reduced ? 140 : 600);
  });

  return () => clearTimeout(timer);
}
