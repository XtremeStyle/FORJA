# FORJA 0.43 — movimiento de chasis en TypeScript

## Cambios

- Se migra `stepChassisMotion` a `frontend/src/app/arena/motion-core.ts` con interfaces para controles, geometría de arena, piloto, adaptador físico y resultado del paso.
- Se conservan las fórmulas de aceleración, giro, velocidad por daño, impulso de turbo/nitro, amortiguación, giro de ruedas y criterios de inmovilización.
- El movimiento cinemático mantiene límites del perímetro, rebote y separación de obstáculos por el eje de menor penetración. Si se inyecta el puerto físico, este conserva la autoridad posicional y el núcleo solo entrega la intención de movimiento.
- `pilot-simulation.ts` consume la fuente TypeScript directamente; el generador emite `public/legacy/motion-core.js` para el engine estático. Se retiró la declaración `.d.ts` duplicada.
- Las cinco pruebas de movimiento ahora cargan y ejecutan la fuente TS: paso fijo y orientación, turbo/nitro e incapacidad, rebote en el borde, separación de obstáculo y propiedad del adaptador externo.

## Verificación

- TypeScript estricto y unitarias: **178/178**, cero fallos, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.666.883 bytes raw y 1.623.485 gzip estimados.
- Auditoría pública: aprobada; 94 archivos, 457.255 bytes raw y 161.617 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, cero fallos, cancelaciones o skips.
- Arena, API `/api/health` y runtime responden HTTP 200. No se guardaron capturas ni videos; el servidor permanece activo.

## Límites

- `bot-timers`, geometría/colisión entre robots, pickups y coordinación de efectos continúan en JavaScript.
- El renderer heredado sigue predeterminado; Three y Rapier continúan optativos. No se ejecutó `test:browser` porque genera capturas.
