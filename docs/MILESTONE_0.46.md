# FORJA 0.46 — resultados de ronda y eventos de arena en TypeScript

## Cambios

- Se migran `round-core` y `arena-event` a TypeScript y se retiran sus declaraciones `.d.ts` duplicadas.
- `match-step.ts` consume las reglas TS de ganador de ronda y el pulso de energía; `game-core.ts` consume desde TS las fases inactivas y el cierre del campeonato.
- Se mantienen prioridad de KO, puntuación por daño/impactos/control, límites de categorías, desempates, ventana de aviso del pulso de arena, multiplicador y texto HUD.
- Las pruebas de ambos módulos cargan las fuentes TS directamente; el runtime ESM sigue generándose para el engine heredado.

## Verificación

- TypeScript estricto y unitarias: **178/178**, cero fallos, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.668.171 bytes raw y 1.623.722 gzip estimados.
- Auditoría pública: aprobada; 89 archivos, 456.331 bytes raw y 160.694 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, cero fallos, cancelaciones o skips.
- Arena, módulos de evento/ronda y API `/api/health`: HTTP 200. No se guardaron capturas ni videos; el servidor permanece activo.

## Límites

- Presentación de eventos, replay, HUD/audio y coordinación visual continúan en JavaScript.
- El renderer heredado sigue predeterminado; Three y Rapier continúan optativos. No se ejecutó `test:browser` porque genera capturas.
