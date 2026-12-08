import { validateRegistration, validateLogin } from './validation.js';
import { mountIntro } from './intro.js';
import { ACCOUNT_CREATED, AUTH_WAIT_HINT, AUTH_WAIT_HINT_MS, authErrorMessage } from './auth-feedback.js';

mountIntro(document);
const $ = id => document.getElementById(id);

async function api(path, method = 'GET', data) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), method === 'GET' ? 10000 : 75000);
  try {
    const response = await fetch('/api/auth/' + path, {
      method, credentials: 'same-origin', signal: controller.signal,
      headers: method === 'POST' ? {'Content-Type':'application/json','X-Forja-Client':'1'} : {},
      body: method === 'POST' ? JSON.stringify(data || {}) : undefined
    });
    if (response.status === 204) return null;
    let body = null;
    try { body = await response.json(); } catch { /* Proxy may return HTML during cold start. */ }
    if (!response.ok || !body) throw Object.assign(Error(authErrorMessage(response.status, body?.message)), {status: response.status});
    return body;
  } catch (error) {
    if (error.status) throw error;
    throw Error(authErrorMessage(0));
  } finally { clearTimeout(timer); }
}

const form = $('auth-form');
if (form) {
  const register = document.querySelector('[data-auth-mode]').dataset.authMode === 'register';
  const msg = $('form-message'), submit = $('auth-submit'), label = $('submit-label');
  const initial = label.textContent;
  let busy = false;
  if (!register && new URLSearchParams(location.search).get('created') === '1') {
    msg.textContent = ACCOUNT_CREATED; msg.dataset.kind = 'ok';
  }
  $('show-pass').addEventListener('click', () => {
    const visible = $('password').type === 'password';
    for (const id of ['password','confirm']) if ($(id)) $(id).type = visible ? 'text' : 'password';
    $('show-pass').setAttribute('aria-pressed', String(visible));
    $('show-pass').setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
    $('show-pass').querySelector('span').textContent = visible ? 'Ocultar' : 'Ver';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(form));
    const error = register ? validateRegistration(values) : validateLogin(values);
    if (error) { msg.textContent = error; msg.dataset.kind = 'error'; return; }
    busy = true; submit.disabled = true; form.setAttribute('aria-busy','true');
    label.textContent = 'Procesando…'; msg.textContent = 'Conectando de forma segura…'; msg.dataset.kind = 'pending';
    const wait = setTimeout(() => { msg.textContent = AUTH_WAIT_HINT; }, AUTH_WAIT_HINT_MS);
    try {
      if (register) {
        await api('register','POST',{handle:values.handle,email:values.email,password:values.password});
        msg.textContent = ACCOUNT_CREATED; msg.dataset.kind = 'ok'; form.reset();
        location.assign('/login?created=1');
      } else {
        await api('login','POST',{identifier:values.identifier,password:values.password});
        form.reset(); location.assign('/hub');
      }
    } catch (error) { msg.textContent = error.message; msg.dataset.kind = 'error'; }
    finally { clearTimeout(wait); busy = false; submit.disabled = false; label.textContent = initial; form.setAttribute('aria-busy','false'); }
  });
}

if ($('pilot-name')) {
  const logout = $('session-logout'), retry = $('session-retry');
  let checking = false;
  async function refresh() {
    if (checking) return;
    checking = true; logout.hidden = true; retry.hidden = true;
    $('pilot-status').textContent = 'Comprobando sesión…';
    try {
      const p = await api('me');
      $('pilot-name').textContent = p.handle; $('pilot-status').textContent = 'Tu perfil está sincronizado';
      $('identity-email').textContent = p.email; $('session-link').hidden = true; logout.hidden = false;
    } catch (error) {
      $('pilot-name').textContent = 'invitado'; $('identity-email').textContent = 'Puedes crear una cuenta cuando quieras.';
      $('session-link').hidden = false;
      $('pilot-status').textContent = error.status === 401 ? 'Modo invitado · listo para jugar' : 'Servidor no disponible · puedes jugar como invitado.';
      retry.hidden = error.status === 401;
    } finally { checking = false; }
  }
  retry.addEventListener('click', refresh);
  refresh();
  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try { await api('logout','POST'); location.assign('/'); }
    catch (error) { $('pilot-status').textContent = error.message; logout.disabled = false; }
  });
}

const motionRoot = document.querySelector('.landing, .game-hub');
const reveals = motionRoot?.querySelectorAll('[data-reveal]') ?? [];
if (reveals.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  motionRoot.classList.add('motion-enabled');
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('revealed'); observer.unobserve(entry.target); }
  }), {threshold:.1});
  reveals.forEach(node => observer.observe(node));
  const bar = document.createElement('div'); bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden','true'); document.body.append(bar);
  let frame = 0;
  const paint = () => { frame = 0; const max = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${max > 0 ? Math.max(0,Math.min(1,scrollY/max)) : 0})`; };
  const scroll = () => { if (!frame) frame = requestAnimationFrame(paint); };
  addEventListener('scroll',scroll,{passive:true}); addEventListener('resize',scroll); paint();
}
