import { mountSceneryAudio } from '../assets/scenery-audio.js';
const select = id => document.getElementById(id);
const url = new URL(location.href);
const token = new URLSearchParams(url.hash.slice(1)).get('token');
const mode = url.searchParams.get('mode');
history.replaceState(null, '', url.pathname + url.search);

const answer = select('answer');
const label = select('label');
const form = select('account');
const submit = select('submit');
const status = select('status');
let endpoint = 'request-reset';

if (mode === 'verify') {
  endpoint = token ? 'verify' : 'request-verification';
  select('title').textContent = 'Verificar correo';
  answer.required = false;
  answer.hidden = label.hidden = true;
  submit.textContent = token ? 'Confirmar correo' : 'Enviar enlace de verificación';
} else if (mode === 'reset' && token) {
  endpoint = 'reset';
  select('title').textContent = 'Crear nueva contraseña';
  answer.type = 'password';
  answer.name = 'password';
  answer.autocomplete = 'new-password';
  answer.minLength = 12;
  answer.maxLength = 128;
  label.textContent = 'Nueva contraseña';
  submit.textContent = 'Actualizar contraseña';
}

form.hidden = false;
form.addEventListener('submit', async event => {
  event.preventDefault();
  const payload = endpoint === 'reset' ? { token, password: answer.value }
    : endpoint === 'verify' ? { token } : endpoint === 'request-reset' ? { email: answer.value } : {};
  submit.disabled = true;
  status.textContent = 'Procesando…';
  try {
    const response = await fetch('/api/account/' + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forja-Client': '1' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      status.textContent = error?.message ?? 'No se pudo procesar el enlace.';
      return;
    }
    status.textContent = {
      'request-reset': 'Si el correo pertenece a un piloto registrado, recibirá un enlace temporal.',
      'request-verification': 'Se solicitó el envío del enlace de verificación.',
      reset: 'Contraseña actualizada. Inicia sesión de nuevo.',
      verify: 'Correo confirmado.',
    }[endpoint];
    if (endpoint === 'reset' || endpoint === 'verify') form.hidden = true;
  } catch {
    status.textContent = 'No se pudo conectar. Vuelve a intentarlo.';
  } finally {
    answer.value = '';
    submit.disabled = false;
  }
});

mountSceneryAudio('account');
