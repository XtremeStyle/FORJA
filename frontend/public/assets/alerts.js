let library;
export const iconMarkup = name => `<svg class="forja-icon" aria-hidden="true" focusable="false" width="20" height="20"><use href="/assets/vendor/lucide.svg#${name}"></use></svg>`;

async function alert(options) {
  const url = new URL('/assets/vendor/sweetalert2.mjs', window.location.origin).href;
  library ??= import(/* @vite-ignore */ url).then(result => result.default);
  try {
    const modal = await library;
    return await modal.fire({ buttonsStyling: false, heightAuto: false,
      customClass: { popup: 'forja-alert', confirmButton: 'forja-alert-confirm', cancelButton: 'forja-alert-cancel' },
      ...options });
  } catch {
    return { isConfirmed: false };
  }
}

export async function confirmAction(title, text, confirmButtonText = 'Continuar') {
  const result = await alert({ titleText: title, text, icon: 'warning', showCancelButton: true,
    cancelButtonText: 'Cancelar', confirmButtonText, focusCancel: true });
  return result.isConfirmed;
}

export function notify(title, icon = 'info') {
  return alert({ titleText: title, icon, toast: true, position: 'top-end',
    showConfirmButton: false, timer: 4600, timerProgressBar: true });
}

export async function inviteToLogin() {
  const result = await alert({ titleText: 'Acceso de piloto', text: 'Inicia sesión o crea tu cuenta para abrir esta parte de FORJA.',
    icon: 'info', iconHtml: iconMarkup('lock'), confirmButtonText: 'Iniciar sesión', showCancelButton: true, cancelButtonText: 'Seguir como invitado' });
  if (result.isConfirmed) window.location.assign('/login');
}
