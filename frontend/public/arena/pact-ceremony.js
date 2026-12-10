// Pact ceremony: the pilot signs the contract and presses the Foundry seal.
// A sealed contract opens the relay table.

export const ceremonyMarkup = `
  <div class="pact-ceremony" data-ceremony>
    <div class="pact-paper pact-contract" role="group" aria-labelledby="pact-ceremony-title">
      <div class="pact-emblem" aria-hidden="true">Ⅸ</div>
      <p class="pact-inventory">FUNDICIÓN IX / ARCHIVO SELLADO</p>
      <h3 id="pact-ceremony-title">Contrato de reencarnación</h3>
      <p class="pact-drop">El piloto abajo firmante acepta el registro de la caja negra F-09 y la disputa con Lucifer en la pista. La firma y el sello quedan archivados.</p>
      <div class="pact-sign-line">
        <span>Firma del piloto</span>
        <canvas data-signature width="640" height="180" aria-label="Zona de firma"></canvas>
      </div>
      <div class="pact-seal-slot" data-seal-slot aria-hidden="true"><span>SELLO DE LA FUNDICIÓN</span></div>
    </div>
    <div class="pact-step" data-sign-step>
      <p class="pact-hint" data-hint aria-live="polite">Paso 1 de 2 · Dibuja tu firma con el ratón o el dedo, o escríbela abajo.</p>
      <label class="pact-text-fallback">Indicativo de firma
        <input data-signature-text type="text" maxlength="32" autocomplete="off" placeholder="p. ej. ATLAS">
      </label>
      <div class="pact-actions">
        <button type="button" class="ghost" data-clear>Borrar</button>
        <button type="button" class="primary" data-sign disabled>Firmar el contrato</button>
      </div>
    </div>
    <div class="pact-step" data-stamp-step hidden>
      <p class="pact-hint" data-stamp-hint aria-live="polite">Paso 2 de 2 · La firma quedó registrada. Estampa el sello de cera.</p>
      <button type="button" class="wax-seal" data-stamp aria-pressed="false">
        <span class="wax-seal-face" aria-hidden="true">Ⅸ</span>
        <span class="wax-seal-label">Presionar el sello</span>
      </button>
      <button type="button" class="primary" data-continue hidden>Abrir la mesa de relés <span aria-hidden="true">→</span></button>
    </div>
  </div>
`;

const REDUCED = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function mountCeremony(root, finish, cue = () => {}) {
  const canvas = root.querySelector('[data-signature]');
  const text = root.querySelector('[data-signature-text]');
  const sign = root.querySelector('[data-sign]');
  const clear = root.querySelector('[data-clear]');
  const hint = root.querySelector('[data-hint]');
  const signStep = root.querySelector('[data-sign-step]');
  const stampStep = root.querySelector('[data-stamp-step]');
  const stamp = root.querySelector('[data-stamp]');
  const sealSlot = root.querySelector('[data-seal-slot]');
  const next = root.querySelector('[data-continue]');
  const stampHint = root.querySelector('[data-stamp-hint]');
  const context = canvas.getContext('2d');

  let ink = false;
  let signed = false;
  let stamped = false;
  let drawing = false;
  let last = null;

  function sizeCanvas() {
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const box = canvas.getBoundingClientRect();
    canvas.width = Math.max(320, Math.round((box.width || 320) * ratio));
    canvas.height = Math.round((box.height || 90) * ratio);
    if (!context) return;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 2.4 * ratio;
    context.strokeStyle = '#2b1b10';
    ink = false;
    sign.disabled = true;
  }

  function point(event) {
    const box = canvas.getBoundingClientRect();
    const ratio = canvas.width / (box.width || canvas.width);
    return [(event.clientX - box.left) * ratio, (event.clientY - box.top) * ratio];
  }

  function begin(event) {
    if (signed || !context) return;
    drawing = true;
    last = point(event);
    canvas.setPointerCapture?.(event.pointerId);
  }

  function move(event) {
    if (!drawing || signed) return;
    const now = point(event);
    context.beginPath();
    context.moveTo(...last);
    context.lineTo(...now);
    context.stroke();
    last = now;
    if (!ink) {
      ink = true;
      sign.disabled = false;
      hint.textContent = 'Firma lista. Pulsa «Firmar el contrato».';
    }
  }

  function end() { drawing = false; last = null; }

  function writeSignature(value) {
    const ratio = canvas.width / (canvas.getBoundingClientRect().width || canvas.width);
    if (!context) { ink = Boolean(value); sign.disabled = !ink; return; }
    context.clearRect(0, 0, canvas.width, canvas.height);
    const size = Math.min(canvas.height * .6, canvas.width / Math.max(6, value.length) * 1.35);
    context.font = `italic 700 ${Math.round(size)}px Georgia, 'Times New Roman', serif`;
    context.fillStyle = '#2b1b10';
    context.textBaseline = 'middle';
    context.fillText(value, 18 * ratio, canvas.height * .55);
    ink = Boolean(value);
    sign.disabled = !value;
  }

  function reset() {
    context?.clearRect(0, 0, canvas.width, canvas.height);
    ink = false;
    sign.disabled = true;
    text.value = '';
    hint.textContent = 'Paso 1 de 2 · Dibuja tu firma con el ratón o el dedo, o escríbela abajo.';
  }

  canvas.addEventListener('pointerdown', begin);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', end);
  text.addEventListener('input', () => {
    if (signed) return;
    const value = text.value.trim();
    if (value) {
      writeSignature(value);
      hint.textContent = 'Firma lista. Pulsa «Firmar el contrato».';
    } else reset();
  });

  clear.addEventListener('click', reset);
  sign.addEventListener('click', () => {
    if (signed || !ink) return;
    signed = true;
    canvas.setAttribute('aria-label', 'Firma registrada');
    cue('contract-stamp', .62);
    signStep.hidden = true;
    stampStep.hidden = false;
    stamp.focus();
  });
  stamp.addEventListener('click', () => {
    if (stamped) return;
    stamped = true;
    stamp.disabled = true;
    stamp.setAttribute('aria-pressed', 'true');
    stamp.classList.add('stamped');
    const mark = document.createElement('span');
    mark.className = 'wax-seal-mark';
    mark.textContent = 'Ⅸ';
    sealSlot.append(mark);
    sealSlot.classList.add('sealed');
    stampHint.textContent = 'Contrato sellado. Ve a la mesa para decidir con cuánto calor empiezan los motores.';
    cue('unlock', .7);
    next.hidden = false;
    next.focus();
    if (!REDUCED()) stamp.animate(
      [{ transform: 'translateY(-14px) scale(1.16)', opacity: .7 }, { transform: 'translateY(0) scale(1)', opacity: 1 }],
      { duration: 460, easing: 'cubic-bezier(.19,1,.22,1)' },
    );
  });
  next.addEventListener('click', () => { if (stamped) finish(); });

  sizeCanvas();
  return () => { signed = true; };
}
