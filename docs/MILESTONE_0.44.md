# FORJA 0.44 — temporizadores de piloto en TypeScript

## Cambios

- `advanceBotTimers` e interfaces `TimedBot`/`BotTimerEvents` pasan a `frontend/src/app/arena/bot-timers.ts`.
- La simulación conserva orden y reglas de expiración de mejoras, combos, destellos, reloj de daño, cooldown, acción activa, recuperación y tiempo de vuelco.
- `pilot-simulation.ts` consume ya las fuentes TS de temporizadores, movimiento y recursos. El generador publica el runtime ESM para el engine estático.
- Las tres pruebas de temporizadores ejecutan la fuente TS: decremento y decaimiento, cierre de combo/cadencia visual por etapa y activación de recuperación con su lock.
- Se quitó el `.d.ts` duplicado del módulo legado.

## Verificación

- TypeScript estricto y unitarias: **178/178**, cero fallos, cancelaciones, skips o TODO.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.667.209 bytes raw y 1.623.571 gzip estimados.
- Auditoría pública: aprobada; 93 archivos, 457.167 bytes raw y 161.474 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, cero fallos, cancelaciones o skips.
- Arena, `/legacy/bot-timers.js` y API `/api/health`: HTTP 200. No se guardaron capturas ni videos; el servidor permanece activo.

## Límites

- Colisiones entre robots, pickups, distribución de eventos y efectos aún mezclan dominio y engine JavaScript.
- El renderer heredado sigue predeterminado; Three y Rapier continúan optativos. No se ejecutó `test:browser` porque genera capturas.
