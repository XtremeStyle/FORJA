/** Shared feedback contract; never treats a network error as an authenticated session. */
export const AUTH_WAIT_HINT_MS = 5000;
export const AUTH_WAIT_HINT = 'El servidor está tardando en responder. Puedes esperar o jugar como invitado.';
export const AUTH_UNAVAILABLE = 'No se pudo conectar con el servidor. Puedes volver a intentar o jugar como invitado.';
export const ACCOUNT_CREATED = 'Cuenta creada. Inicia sesión para continuar.';
export function authErrorMessage(status, message) {
  if (status === 429) return 'Demasiados intentos. Espera un momento y vuelve a intentarlo.';
  if (status >= 400 && status < 500 && typeof message === 'string' && message.trim()) return message;
  return AUTH_UNAVAILABLE;
}
