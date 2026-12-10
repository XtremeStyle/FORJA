/** Pure shared client validation. The Java server independently enforces its own rules. */
const emailPattern = /^[^\s@]{1,64}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
export function validateRegistration({handle,email,password,confirm}) {
  if(!/^[A-Za-z0-9_-]{3,24}$/.test(handle.trim())) return 'Identificador: 3–24 letras, números, guion o guion bajo.';
  if(email.trim().length>254||!emailPattern.test(email.trim())) return 'Introduce un correo válido, como piloto@gmail.com, @hotmail.com, @yahoo.com o el de tu institución.';
  if(password.length<12||password.length>128||/[\x00-\x1f\x7f-\x9f]/.test(password)) return 'Usa entre 12 y 128 caracteres, sin caracteres de control.';
  if(password!==confirm) return 'Las contraseñas no coinciden.';
  return '';
}
export function validateLogin({ identifier, password }) {
  const email = identifier.trim();
  if (email.length > 254 || !emailPattern.test(email)) return 'Introduce un correo válido, como piloto@gmail.com, @hotmail.com o @yahoo.com.';
  return !password || password.length > 128 ? 'Introduce tu contraseña.' : '';
}
