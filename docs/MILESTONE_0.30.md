# FORJA 0.30 — aplicación del impacto de combate

**Estado:** consecuencias de un golpe seleccionado se aplican desde reglas desacopladas, sin renderer.

## Cambios

- `applyMeleeContact` muta estado de combate: blindaje, cooldown, charge/active, hit/flash/roll, knockback, vuelco, combo y estadísticas.
- `Game.collide` conserva el port físico (`tip`), partículas, audio, callbacks, shake y HUD.
- Seis pruebas del núcleo cubren mitigación/umbrales, contactos elegibles, estado completo tras golpe, combo y lanzamiento de flipper.

## Verificación

- Unitarias **146/146**; arena/replay/cinemática **28/28**; nueve regresiones legacy pasaron.
- Build y auditoría `dist`: aprobados; 68 archivos, 4.632.969 bytes raw y 1.611.660 gzip estimados.
- Auditoría `public`: 85 archivos, 434.095 bytes raw y 153.555 gzip estimados, cero fallos.
- `test:physics` pasó **1/1** con Rapier optativo, incluyendo volteo, recuperación y lifecycle de arena.

La selección de pareja/collision y los efectos siguen coordinados en `Game`; el núcleo no ejecuta aún una partida completa por sí solo.
