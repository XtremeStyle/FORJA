# FORJA 0.38 — GameCore en TypeScript

## Cambios

- La fuente de `GameCore` pasa a `frontend/src/app/arena/game-core.ts`, con tipos concretos para estado de partida, frames, eventos, pilotos y puerto de física. Se eliminan el JS fuente manual y su declaración duplicada.
- El build comprueba tipos con `tsc --strict`, transpila la fuente y genera `frontend/public/legacy/game-core.js` para conservar los imports ESM del runtime de Arena. Vite empaqueta después la arena con ese módulo.
- Las pruebas unitarias cargan y ejecutan la fuente TS transpilada; el harness histórico de combate sigue usando el artefacto JS de publicación. La prueba de assets comprueba las rutas de import en el staging real.
- Las transiciones de ronda, puntuación, countdown, intermisión, campeonato y eventos conservan la paridad existente. Renderer legado y física Rapier siguen desacoplados mediante el puerto de física actual.

## Verificación

- TypeScript estricto y unitarias: **177/177**, cero fallos, errores, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.664.503 bytes raw y 1.623.179 gzip estimados.
- Auditoría pública: aprobada; 99 archivos, 460.098 bytes raw y 163.551 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, cero errores, cancelaciones o skips.
- Arena, módulo generado `/legacy/game-core.js` y proxy `/api/health`: HTTP 200. No se guardaron capturas ni videos.

## Límites

- El propietario de estado ya es TypeScript; los módulos de reglas (`match-step`, combate, movimiento y rondas) y el coordinador de presentación siguen en JavaScript.
- Este checkpoint no crea un `RenderAdapter` general ni cambia el renderer predeterminado. Rapier sigue optativo.
- El test `test:browser` completo no se ejecutó porque guarda capturas; la regresión física de navegador sí cubrió el runtime integrado sin producirlas.
