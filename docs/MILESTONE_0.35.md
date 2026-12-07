# FORJA 0.35 — código de fábrica (easter egg)

**Fecha:** 7-dic-2026. **Commit:** `1a62f5b feat: add factory code easter egg to arena`.

## Cambios

- Módulo nuevo `frontend/public/arena/easter-egg.js` con frase ficticia corta y máquina de estado pura.
- La arena consume la secuencia en su listener de teclado; al completarse dispara anuncio y línea de evento.

## Verificación

- Unitarias estrictas: **171/171**, cero fallos, cancelaciones, skips o TODO.
- Build Angular/Vite + auditoría `dist` y `audit:public`: aprobados; `npm audit`: 0 vulnerabilidades.

## Estado

- El disparador funciona con cualquier teclas libres; no intercepta controles de juego.
- Verificación posterior: Chromium contra la arena real recibió la secuencia `GHOST` y mostró `CÓDIGO DE FÁBRICA: MODO GHOST ACTIVADO` en el anuncio. No se guardaron capturas.
- Continúa pendiente avanzar campaña, modos y web.
