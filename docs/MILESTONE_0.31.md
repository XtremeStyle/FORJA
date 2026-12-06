# FORJA 0.31 — simulación fija de piloto

**Estado:** un piloto avanza por un paso fijo sin instancia del renderer.

## Cambios

- `stepPilotSimulation` coordina timers, recuperación, altura arcade, turbo, movimiento y recursos para un piloto; recibe puertos de arena y física.
- Devuelve eventos de FX/feedback, límites, flancos de acción y tiempo de control; Game consume esos eventos para audio, partículas y estadísticas.
- `Game.stepBot` delega el paso de simulación. La entrada, match state, combate entre robots y presentación aún pertenecen a Game.
- Tres pruebas de integración cubren ruta arcade, captura temporal de efectos y orden/propiedad del adapter físico.

## Verificación

- Unitarias **149/149**; arena/replay/cinemática **28/28**; nueve regresiones legacy pasaron.
- Build y auditoría `dist`: aprobados; 69 archivos, 4.634.249 bytes raw y 1.612.218 gzip estimados.
- Auditoría `public`: 87 archivos, 436.071 bytes raw y 154.465 gzip estimados, cero fallos.
- `test:physics` pasó **1/1**; Rapier ejecutó movimiento, vuelco, recuperación y ciclos de arena con este paso integrado.

Esto es el primer vertical slice por-piloto sin renderer, no un `GameCore` completo: match, pickups/collision orchestration, replay y lifecycle siguen bajo `Game`.
