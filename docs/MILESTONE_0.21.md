# FORJA 0.21 — integración de movimiento desacoplada

**Estado:** integración horizontal de chasis extraída del ciclo de render y cubierta para las rutas arcade y física inyectada. El renderer no participa en las reglas de aceleración, giro o perímetro.

## Cambios

- `frontend/public/legacy/motion-core.js` toma piloto, controles, paso fijo, arena, boost y adaptador físico; aplica la velocidad, giro, rueda, aceleración y respuesta del perímetro/obstáculos. Devuelve comandos de movimiento y eventos de límite; el juego conserva audio, partículas, energía, carga, combate y HUD.
- Con adaptador físico, el núcleo envía el target de velocidad al port `drive`; Rapier integra posición y colisiones en su propio paso. Sin adaptador, el núcleo conserva el integrador cinemático, límites de arena, restitución y obstáculos actuales.
- `motion-core.d.ts` declara el contrato de entrada/salida y el puerto físico. Angular y el auditor de distribución incluyen explícitamente el módulo.
- Cinco tests prueban aceleración/rumbo, boost/Nitro y estado volcado, choque con perímetro, respuesta a obstáculos y uso exclusivo del adaptador inyectado.

## Verificación

- Unitarias frontend: **120/120**, cero fallos, cancelaciones, omitidas o TODO.
- Arena: **11/11**; regresión de reglas/combate/IA legacy pasó con las tres dificultades.
- Build Angular/Vite y auditoría `dist`: aprobados; 62 archivos, 4.626.715 bytes raw y 1.608.597 gzip estimados, dentro del presupuesto. Chunk Three continúa lazy y Vite conserva su aviso de 523 kB raw.
- Auditoría `public`: 73 archivos, 425.717 bytes raw y 149.415 gzip estimados, cero fallos.
- `test:physics`: **1/1** con Chromium/SwiftShader; movimiento, daño, vuelco, recuperación, replay y ciclos de vida siguen funcionando.

Sin capturas ni videos nuevos. `engine.js` todavía contiene estado de partida, temporizadores, daño, pickups, combate y coordinación; esto no termina el game-core ni convierte Rapier en física predeterminada. No hubo prueba en GPU/teléfono físico.
