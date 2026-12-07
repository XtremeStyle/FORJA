# FORJA 0.41 — recursos térmicos y energía en TypeScript

## Cambios

- Se migra `resource-core` a `frontend/src/app/arena/resource-core.ts`, con tipos para recurso, entrada de control, estado del turbo y eventos de transición.
- El contrato admite pilotos antiguos que aún no declaran `heat`, `overheated` o `boostHeld`; el primer paso inicializa calor de forma segura. Se conserva el desbloqueo térmico a 42, bloqueo a 88, calentamiento a 34/s, enfriamiento a 18/s y drenaje de energía existente.
- El build tipa y genera `resource-core.js`; los tipos de `pilot-simulation.d.ts` ahora apuntan a la fuente TS. Sus módulos ESM mantienen rutas públicas.
- Se añade regresión de piloto legado sin campos térmicos y se trasladan las pruebas de recursos a la fuente TS.

## Verificación

- TypeScript estricto y unitarias: **178/178**, cero fallos, errores, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.666.302 bytes raw y 1.623.461 gzip estimados.
- Auditoría pública: aprobada; 96 archivos, 458.571 bytes raw y 162.444 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, cero fallos, cancelaciones o skips.
- Arena, `/legacy/resource-core.js`, `/legacy/pilot-simulation.js` y `/api/health`: HTTP 200. No se guardaron capturas ni videos.

## Límites

- `pilot-simulation`, movimiento, temporizadores, colisión y pickups aún conservan implementación JS.
- Renderer heredado sigue predeterminado; Three y Rapier continúan optativos. `test:browser` completo no se ejecutó porque produce capturas.
