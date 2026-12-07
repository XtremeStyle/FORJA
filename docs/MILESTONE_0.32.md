# FORJA 0.32 — sobrecarga de arena y ciclo de match

## Cambios

- `match-step.js` coordina los pasos activos de ambos pilotos, power-ups, contactos, física, estadísticas y resultado de ronda fuera del renderer. `Game` consume sus eventos para audio, HUD, reacciones y partículas.
- La arena inicia una sobrecarga a los 16 s de simulación de cada ciclo: aviso previo de 6 s, pulso de 6 s con recarga de energía +60%, y repetición cada 32 s. Ambos pilotos reciben la misma regla; entrenamiento queda intacto. El evento no causa daño.
- El aviso se presenta en el marcador, la pista muestra anillos de advertencia y pulso, y la cabina lo anuncia por subtítulo/voz opcional. Landing y hub explican la mecánica antes de entrar al combate.
- Se corrigió la placa «¡COMBATE!» que quedaba sobre la arena después del conteo: desaparece al terminar su ventana de 0,8 s. El estado del evento se limpia al cerrar la ronda.

## Verificación

- Unitarias estrictas: **157/157**, cero fallos, cancelaciones, omitidas o TODO.
- `tests/legacy/powerups.mjs`: 9 comprobaciones aprobadas.
- Navegador: **6/6** combinaciones de escritorio/móvil y WebGL/Three.js en Chromium + SwiftShader; regresión de Rapier **1/1**, incluida recuperación, combate, replay y ciclos de arena. La prueba de escena verificó HUD, aviso previo y pulso activo, y recarga de energía en los dos pilotos; se usó un tiempo de simulación controlado para no esperar con el reloj degradado de SwiftShader.
- Build Angular/Vite: **71 archivos**, 4.645.001 bytes raw y 1.615.787 bytes de gzip estimado; auditoría sin fallos.
- Auditoría del árbol público: **91 archivos**, 444.753 bytes raw y 157.544 bytes de gzip estimado; sin fallos.

SwiftShader es emulación por software y no predice el rendimiento en GPU o teléfonos físicos. El ciclo se mide con reloj de simulación: una pestaña con frame rate muy bajo puede tardar más en llegar al aviso en tiempo de pared. No se generaron capturas ni videos para este hito.

La revisión local sigue disponible en `http://192.168.1.16:4200`; la API responde con el adaptador Spring/PostgreSQL local. No es una publicación de producción.
