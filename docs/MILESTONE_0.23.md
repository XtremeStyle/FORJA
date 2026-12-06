# FORJA 0.23 — reglas de recogida de power-ups

**Estado:** elegibilidad, selección justa del colector y cambios de estado de power-ups están desacoplados del renderer.

## Cambios

- `pickup-core.js` resuelve vida/suelo/vuelco, disponibilidad de reparación y buffs, selección por distancia y empate justo, y efectos de reparación/escudo/carga/Nitro sobre el estado.
- `Game` conserva cooldowns, prioridad de modo entrenamiento, estadísticas, audio, partículas, callbacks y HUD; la política de IA consume la misma regla de elegibilidad.
- El módulo y sus imports relativos están incluidos en Angular y en la lista de assets runtime permitidos.
- Tres pruebas verifican elegibilidad, competencia/empates y cambios acotados de estado.

## Verificación

- Unitarias: **127/127**; arena: **11/11**; nueve verificaciones legacy de power-ups, combate e IA pasaron.
- Build y auditoría `dist`: aprobados; 64 archivos, 4.628.850 bytes raw y 1.609.713 gzip estimados.
- Auditoría `public`: 77 archivos, 428.423 bytes raw y 150.852 gzip estimados, cero fallos.
- La suite de navegador con Rapier pasó **1/1** en Chromium/SwiftShader; sin evidencia visual nueva.

`engine.js` todavía gestiona timers/cooldowns, estado de partida, aplicación de callbacks y coordinación entre módulos. Este milestone extrae reglas y decisión de recogida, no los sistemas completos de arena o dominio.
