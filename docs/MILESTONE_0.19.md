# FORJA 0.19 — reloj de simulación y poses de presentación

**Estado:** bloque incremental implementado y verificado en la revisión local. Es una base para separar el núcleo del juego; no representa la extracción completa de `game-core` ni una promoción de Rapier a la ruta predeterminada.

## Cambios

- `frontend/public/legacy/fixed-step.js` separa el reloj del bucle de `requestAnimationFrame`. Conserva actualización fija a 60 Hz, limita los saltos a 150 ms (máximo nueve pasos por frame), informa tiempo real y tiempo de simulación por separado y permite reiniciar el acumulador al pausar.
- La interpolación de presentación produce posiciones lineales y orientación por el arco angular más corto. Solo se aplica al renderer: reglas, HUD, colisiones, replays y progreso siguen leyendo las poses de simulación.
- `replay-view.js` declara explícitamente un estado de presentación sin interpolación propia para reutilizar el render de Arena. La distribución Angular permite el nuevo módulo como parte del runtime legacy compartido.
- `frontend/tests/fixed-step.test.mjs` cubre primer frame, acumulación, clamp, timestamps invertidos, pausa, reset, interpolación angular y límites de alpha.

## Verificación

- `mise exec -- npm run test:unit`: **110/110**, cero fallos, cancelaciones, omitidas o TODO.
- `FORJA_BROWSER_URL=http://192.168.1.16:4200 mise exec -- npm run test:physics`: **1/1**. Chromium/SwiftShader recorrió movimiento, impacto, vuelco, recuperación, apertura de replay, diez ciclos de replay y diez ciclos de arena. No equivale a prueba de GPU o móvil físico.
- `mise exec -- npm run build`: Angular y auditoría `dist` aprobados; 60 archivos, 4.623.027 bytes raw y 1.607.086 bytes gzip estimados, dentro de los límites. Vite conserva su advertencia del chunk Three de 523 kB raw, lazy-loaded.
- `mise exec -- npm run audit:public`: 69 archivos, 421.171 bytes raw y 147.445 gzip estimados, sin fallos. `git diff --check` limpio.

No se guardaron capturas ni videos. Los siguientes bloques siguen siendo separar reglas/IA/entrada de render y audio, hacer snapshots de física con ciclo de vida explícito, añadir pruebas de paridad y medir hardware Android/iOS real.
