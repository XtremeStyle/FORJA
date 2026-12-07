# FORJA 0.47 — frontera inicial de RenderAdapter

## Cambios

- Se define `RenderAdapter` en TypeScript con el contrato de colas opacas/transparentes, identidad del renderer, primitivas, cámaras, frame, métricas, caché estática y liberación.
- `adaptRenderAdapter` valida una sola vez el objeto inyectado al iniciar Arena y preserva identidad/capacidades opcionales. `engine.js` usa este límite para el renderer heredado y el Three opcional.
- Se genera el módulo bajo `public/arena/render-adapter.js`, que ya forma parte del árbol público común y permite actualizar el servidor de revisión activo sin recargar su allowlist de módulos `legacy`.
- Se agregan pruebas unitarias de contrato y un smoke de Chromium que abre Arena con el renderer heredado y Three, sin guardar capturas.

## Verificación

- TypeScript estricto y unitarias: **181/181**, cero fallos, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 79 archivos, 4.670.332 bytes raw y 1.624.500 gzip estimados.
- Auditoría pública: aprobada; 90 archivos, 457.701 bytes raw y 161.221 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Smoke Rapier: **1/1**; smoke de adaptador en ambos renderers: **1/1**.
- Arena, `/arena/render-adapter.js` y API `/api/health`: HTTP 200. Servidor activo; sin capturas/videos.

## Límites

- Este primer contrato valida capacidades y ciclo de vida del renderer, pero el armado de escena, cámaras, partículas y comandos de dibujo aún reside en `engine.js`.
- No cambia el renderer predeterminado: el legado sigue por defecto; Three/Rapier continúan optativos. No se ejecutó `test:browser` porque genera capturas.
