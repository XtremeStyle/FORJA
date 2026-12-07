# FORJA 0.39 — paso de partida en TypeScript

## Cambios

- Se migra `match-step` a `frontend/src/app/arena/match-step.ts`: actualización del paso activo, resolución de contactos y daño, recolección de potenciadores y reinicio tras knockout de entrenamiento.
- Se tipan pilotos de partida, estado, estadísticas, snapshots de impactos, eventos y puerto físico. `GameCore` consume ahora el contrato de la fuente TS vecina, no una declaración manual separada.
- El generador compila ambos módulos al runtime estático de Arena y el chequeo TypeScript estricto cubre las dos fuentes. Las pruebas ejercitan los módulos TS transpilados y el harness mantiene compatibilidad con el runtime publicado.
- Se conservan el orden de actualización: movimiento → paso físico/sync → pickups → contactos/daño → reconcile, y la misma prioridad de knockout/temporizador.

## Verificación

- TypeScript estricto y unitarias: **177/177**, cero fallos, errores, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.665.416 bytes raw y 1.623.298 gzip estimados.
- Auditoría pública: aprobada; 98 archivos, 459.403 bytes raw y 163.040 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, sin fallos, cancelaciones ni skips.
- Arena, `/legacy/match-step.js`, `/legacy/game-core.js` y `/api/health`: HTTP 200. No se guardaron capturas ni videos.

## Límites

- Los núcleos de movimiento, combate, colisión, recursos, pickups y reglas de ronda aún son JavaScript con contratos existentes.
- La clase `Game` sigue coordinando presentation/audio/HUD y mantiene el renderer heredado como predeterminado. Three y Rapier continúan optativos.
- No se ejecutó `test:browser` porque guarda capturas; Rapier verificó el runtime de Arena en navegador sin generar material visual.
