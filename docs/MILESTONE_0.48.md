# FORJA 0.48 — frame visual tipado

## Cambios

- `createRenderFrame` arma en TypeScript la pose interpolada de pilotos, ángulos, cámara compartida/individual, FOV, vibración, pulso visual de arena, niebla, acento y escala de calidad.
- `engine.js` consume ese frame para enviar datos al renderer. La salida mantiene selección de cámara local/solo, override cinematográfico y pulso reducido cuando la opción de movimiento está desactivada.
- El cálculo del frame no muta las entidades de simulación. El renderer heredado/Three siguen recibiendo las mismas colas y comandos de dibujo; no se cambió el renderer predeterminado.
- Se amplían las pruebas del adaptador para interpolación, wrap angular, modos de cámara, override, pulso y calidad.

## Verificación

- TypeScript estricto y unitarias: **184/184**, cero fallos, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 79 archivos, 4.673.399 bytes raw y 1.625.642 gzip estimados.
- Auditoría pública: aprobada; 90 archivos, 460.107 bytes raw y 162.023 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium: **1/1**; smoke de frame/adaptador con renderer heredado y Three: **1/1**.
- Arena, `/arena/render-adapter.js` y API `/api/health`: HTTP 200. Servidor activo; sin capturas/videos.

## Límites

- Emisión de geometría de robots, pickups y partículas, composición completa de la escena y comandos de bajo nivel siguen en `engine.js`/`render3d.js`.
- Three y Rapier siguen optativos. No se ejecutó `test:browser` porque genera capturas.
