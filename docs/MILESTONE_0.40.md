# FORJA 0.40 — reglas de combate en TypeScript

## Cambios

- Se migra `combat-core` a `frontend/src/app/arena/combat-core.ts`, con contratos para combatientes, pilotos, estadísticas, impactos y normales de colisión.
- `match-step.ts` consume directamente el módulo TS; `engine.js`, `pickup-core.js` y el runtime ESM siguen leyendo el JS generado en `public/legacy/combat-core.js`.
- El build verifica tipos de los tres módulos de dominio y genera sus artefactos de ejecución. Las pruebas de daño, umbrales, escudo, cadencia de vuelco, arco de contacto, impulsos, cooldown y combos ejecutan la fuente TS.
- Se conservan fórmulas y umbrales de combate, incluido el resultado para cada familia actual de armas ficticias.

## Verificación

- TypeScript estricto y unitarias: **177/177**, cero fallos, errores, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.665.960 bytes raw y 1.623.386 gzip estimados.
- Auditoría pública: aprobada; 97 archivos, 458.831 bytes raw y 162.645 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, sin fallos, cancelaciones ni skips.
- Arena, `/legacy/combat-core.js`, `/legacy/match-step.js`, `/legacy/game-core.js` y `/api/health`: HTTP 200. No se guardaron capturas ni videos.

## Límites

- Movimiento, colisión, recursos, pickups, eventos y reglas de ronda aún tienen implementación JavaScript.
- El renderer heredado sigue predeterminado; Three y Rapier permanecen optativos. `test:browser` completo no se ejecutó porque genera capturas.
