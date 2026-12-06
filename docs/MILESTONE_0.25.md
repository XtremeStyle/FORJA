# FORJA 0.25 — transiciones temporizadas de ronda

**Estado:** countdown e intermisión avanzan ahora mediante reglas puras del núcleo de ronda.

## Cambios

- `advanceInactivePhase` calcula cuenta atrás, cambio de etiqueta, inicio activo e intermisión vencida sin audio, callbacks, partículas ni renderer.
- `Game.update` aplica esas transiciones y conserva sonidos/anuncios, limpieza de input, partículas, siguiente ronda y fin de campeonato.
- Cinco pruebas de `round-core` cubren puntuación, KO/cierre, countdown, anti-repetición de anuncios e intermisión.

## Verificación

- Unitarias: **132/132**; arena/replay/cinemática **28/28**; nueve regresiones legacy pasaron.
- Build y auditoría `dist`: aprobados; 65 archivos, 4.630.006 bytes raw y 1.610.312 gzip estimados.
- Auditoría `public`: 79 archivos, 430.035 bytes raw y 151.648 gzip estimados, sin fallos.
- `test:physics` pasó **1/1** en Chromium/SwiftShader y recorrió movimiento, daño, recuperación, replay y ciclos de arena.

`engine.js` sigue coordinando active gameplay, timers de buffs/cooldowns, físicas y finalización. Se separaron reglas de avance de fase, no todo el estado de partida.
