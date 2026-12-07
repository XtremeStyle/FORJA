# FORJA 0.37 — extracción de controles de piloto

## Cambios

- Se extrae la traducción de teclado, gamepad y entrada externa de `Game` a `input-core.js`, un módulo puro que entrega el contrato estable de `PilotControls`.
- El módulo declara tipos para piloto, ejes/botones de gamepad y entradas externas. P1/P2 conservan sus teclas, botones y deadzone de 0,17; training mantiene P2 neutral y las partidas contra IA delegan su piloto a `ArenaAIPolicy`.
- Se conservan por separado las teclas sostenidas y las pulsaciones de un frame, evitando combinar sets en cada paso de simulación.
- El nuevo módulo se incorpora explícitamente a la lista de runtime y a los assets permitidos de publicación.
- Pruebas nuevas cubren teclado de ambos pilotos, deadzone y signos de ejes, botones, entrada externa acotada, pulsaciones de un frame, modo training y delegación de IA.

## Verificación

- Unitarias estrictas: **177/177**, cero fallos, errores, cancelaciones, skips o TODO.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.663.478 bytes raw, estimación gzip de 1.623.014 bytes, dentro del presupuesto.
- Auditoría pública: aprobada; 100 archivos, 460.503 bytes raw y 164.059 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra el servidor de revisión: **1/1**; el escenario automatizado cubre movimiento por teclado, física, combate, recuperación y ciclos de arena. La suite no genera capturas.
- Verificación de integración adicional en Chromium: la secuencia `GHOST` anunció el texto de fábrica esperado en `#announcement`; no se guardaron capturas.
- Servidor de revisión conservado en `http://192.168.1.16:4200`; página de arena y proxy API respondieron HTTP 200.

## Límites

- La ruta de controles ya tiene un borde tipado y pruebas aisladas; `Game` y la simulación siguen en JavaScript. No se afirma que el núcleo completo se haya migrado a TypeScript.
- El test browser completo `test:browser` guarda capturas por diseño y no se ejecutó por la instrucción de no crear capturas ni videos.
- Renderer heredado sigue siendo el predeterminado; este hito no cambia selección de renderer ni física.
