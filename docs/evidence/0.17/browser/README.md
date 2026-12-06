# Evidencia 0.17 — navegador

Capturas actuales de Chromium al abrir la arena con el renderer WebGL heredado (`desktop.png`, `mobile-portrait.png`, `mobile-landscape.png`). `mobile-telemetry-expanded.png` muestra el HUD expandido durante una ronda. `browser-check.json` conserva los seis perfiles ejecutados (dos renderers × tres viewports) y el FPS observado en la corrida.

La suite se ejecutó desde Angular/Spring/PostgreSQL locales con Chromium headless y SwiftShader. Los perfiles móvil usan emulación de viewport y eventos táctiles; no son teléfonos/tabletas físicos. SwiftShader es renderizado por software, así que sus FPS son evidencia de prueba automatizada, no meta alcanzada ni predicción para GPU móvil.

Las capturas del portal y login de bienvenida no cambiaron en esta etapa: siguen en [`evidence/0.16/browser`](../../0.16/browser/README.md). Las capturas, informes y contexto son evidencias de revisión y están fuera del árbol público del juego.
