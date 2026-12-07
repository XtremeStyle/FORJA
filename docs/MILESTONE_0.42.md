# FORJA 0.42 — simulación fija de piloto en TypeScript

## Cambios

- `pilot-simulation` se migra a `frontend/src/app/arena/pilot-simulation.ts`, con contratos para piloto, controles, opciones, puerto físico y eventos del paso.
- El módulo integra temporizadores, gravedad/resolución vertical cinemática, intención del turbo, movimiento y recursos; no recibe renderer, HUD, audio ni estadísticas.
- `match-step.ts` consume ahora el paso TS. El generador compila `pilot-simulation.js` para los imports ESM del engine heredado y del runtime de Arena.
- Las pruebas de paso fijo ejecutan la fuente TS y mantienen la paridad de orden recuperación → movimiento → recursos, aviso de daño previo al desplazamiento, controles y tiempo de dominio.

## Verificación

- TypeScript estricto y unitarias: **178/178**, cero fallos, errores, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.666.628 bytes raw y 1.623.471 gzip estimados.
- Auditoría pública: aprobada; 95 archivos, 457.794 bytes raw y 161.973 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, cero fallos, cancelaciones o skips.
- Arena, `/legacy/pilot-simulation.js`, `/legacy/resource-core.js` y `/api/health`: HTTP 200. No se guardaron capturas ni videos.

## Límites

- Temporizadores, movimiento cinemático, colisiones y pickups conservan sus implementaciones JavaScript.
- El renderer heredado permanece predeterminado; Three y Rapier siguen optativos. No se ejecutó `test:browser` porque genera capturas.
