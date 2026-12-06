# FORJA 0.22 — reglas de impacto de combate

**Estado:** el cálculo de un impacto cuerpo a cuerpo y los umbrales de daño están aislados del ciclo del renderer.

## Cambios

- `combat-core.js` calcula mitigación por escudo, daño restante, nivel de blindaje, respuesta pesada y duración/impulso de vuelco sin efectos secundarios.
- `Game.collide` conserva la selección de contactos, separación física, estadísticas, audio, reacción, partículas y HUD, y aplica el resultado del núcleo.
- El contrato TypeScript, la lista de módulos runtime y el staging de Angular incluyen el nuevo módulo.
- Cuatro pruebas cubren límites exactos de blindaje, escudo y KO, clase flipper y cadencia de vuelco del atacante.

## Verificación

- Unitarias: **124/124**; arena: **11/11**; nueve verificaciones legacy de power-ups, combate e IA pasaron.
- Build Angular/Vite y auditoría `dist`: aprobados; 63 archivos, 4.627.568 bytes raw y 1.609.091 gzip estimados, dentro del presupuesto.
- La suite de navegador con Rapier valida daño, vuelco, recuperación, repetición y ciclos de arena.

`engine.js` aún coordina colisiones físicas, contactos, estado, pickups y presentación; este bloque extrae reglas de impacto, no el sistema completo de combate. No se generó evidencia visual.
