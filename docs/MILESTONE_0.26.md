# FORJA 0.26 — timers de piloto

**Estado:** las reglas de timers por piloto ya viven fuera del coordinador y renderer.

## Cambios

- `bot-timers.js` avanza buffs, combos, estado de hit/flash, rodamiento, pulsos de daño, cooldowns, duración activa, recuperación y ventana de vuelco con el paso fijo.
- Devuelve eventos de pulso/recuperación y el objetivo de vuelco; `Game` conserva audio, partículas, feedback y el impulso de física.
- Contrato TypeScript, allowlist y assets Angular actualizados.
- Tres regresiones cubren cadencias, expiraciones y recuperación con cooldown.

## Verificación

- Unitarias: **135/135**; arena/replay/cinemática: **28/28**; nueve verificaciones legacy pasaron.
- Build y auditoría `dist`: aprobados; 66 archivos, 4.630.587 bytes raw y 1.610.654 gzip estimados.
- Auditoría `public`: 81 archivos, 430.877 bytes raw y 152.140 gzip estimados, cero fallos.
- `test:physics` pasó **1/1**; ejecuta movimiento, daño y recuperación/overturn con Rapier en Chromium/SwiftShader.

`Game.stepBot` aún integra el movimiento, alturas, energía/carga, acciones, combate y efectos; los temporizadores de poder-ups siguen separados de la selección de pickups. Falta extraer la transición completa del estado activo.
