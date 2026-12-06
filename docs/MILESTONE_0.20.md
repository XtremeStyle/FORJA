# FORJA 0.20 — IA independiente del renderer

**Estado:** la política de IA de Arena se extrajo a un módulo local de juego. Se mantienen los mismos perfiles y reglas; no es IA autoritativa para duelos online.

## Cambios

- `frontend/public/legacy/ai-policy.js` contiene la política de Recluta, Veterano y Élite. Administra su propio intervalo/intención y decide movimiento, ataque, turbo, recuperación y búsqueda de módulos con el tiempo y estado de juego recibidos.
- `Game.aiControls` adapta el piloto, el rival, los módulos disponibles y `canCollect` al contrato. La política no depende de canvas, renderer, audio, DOM, RAF, sesión ni persistencia.
- `ai-policy.d.ts` describe el contrato de pilotos, módulos y controles. Angular y el auditor de publicación permiten explícitamente `ai-policy.js`; el bundle contiene esa dependencia compartida.
- Las pruebas nuevas cubren el contrato, reset, cadencia de recuperación de Recluta, búsqueda de reparación, anticipación de Élite y límites de mando. `tests/legacy/powerups.mjs` ahora configura el nuevo objeto de política en su fixture y sigue ejecutando combates de 25 s para cada dificultad.

## Verificación

- Unitarias frontend: **115/115**, sin fallos, cancelaciones, omitidas o TODO.
- Arena input/HUD: **11/11**; regresión legacy de power-ups, contactos, balance, IA en las tres dificultades y cosméticos: pasó.
- Build Angular/Vite y auditoría de publicación: aprobados; `dist/forja/browser` tiene 61 archivos, 4.625.064 bytes raw y 1.607.907 bytes gzip estimados, dentro de los límites.
- `test:physics`: **1/1** en Chromium/SwiftShader; conserva el modo default y Rapier optativo, daño, vuelco/enderezado, replay y ciclos de vida.

Sin capturas o videos nuevos. `engine.js` todavía contiene reglas, navegación del estado de partida y presentación; la extracción de IA es un corte arquitectónico, no el game-core completo. El policy replica reglas locales y no constituye protección anti-cheat.
