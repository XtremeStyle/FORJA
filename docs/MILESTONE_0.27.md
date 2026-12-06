# FORJA 0.27 — recursos y pulsaciones del piloto

**Estado:** energía, carga y flancos de turbo/acción están desacoplados del coordinador de arena.

## Cambios

- `resource-core.js` resuelve disponibilidad/arranque de turbo, gasto/recuperación de energía, carga con buff, spin por daño, flanco de acción y activación del flipper.
- `Game.stepBot` usa esos resultados y conserva sonido de arranque, estadísticas y audio de acción.
- Contrato TypeScript y configuración de assets permitidos actualizados.
- Tres regresiones cubren umbral de turbo, clamps y modificadores de recursos, acción de flanco y activación del flipper.

## Verificación

- Unitarias: **138/138**; arena/replay/cinemática: **28/28**; nueve simulaciones legacy pasaron.
- Build y auditoría `dist`: aprobados; 67 archivos, 4.631.405 bytes raw y 1.611.044 gzip estimados.
- Auditoría `public`: 83 archivos, 431.969 bytes raw y 152.708 gzip estimados, cero fallos.
- La regresión Rapier pasó **1/1** con el módulo de recursos integrado, incluyendo movimiento, daño, recuperación y ciclos de arena.

`Game.stepBot` aún decide y coordina acciones de combate, energía/carga/UI y física; no existe todavía un `game-core` que avance una partida sin el renderer.
