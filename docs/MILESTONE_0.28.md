# FORJA 0.28 — colisión entre chasis

**Estado:** corrección física de solapamiento y respuesta normal están desacopladas del renderer.

## Cambios

- `collision-core.js` conserva la distancia mínima, exclusión vertical, normal de contacto, separación y restitución de velocidad según masa.
- `Game.collide` sigue utilizando la normal para decidir ataques cargados, aplicar daño y coordinar feedback/estadísticas.
- Contrato TS y allowlist de Angular/public actualizados.
- Cuatro pruebas cubren colisión frontal, contacto sin velocidad de cierre, cuerpos fuera de rango/altura y posición coincidente.

## Verificación

- Unitarias **142/142**; arena/replay/cinemática **28/28**; nueve regresiones legacy pasaron.
- Build y auditoría `dist`: aprobados; 68 archivos, 4.631.900 bytes raw y 1.611.312 gzip estimados.
- Auditoría `public`: 85 archivos, 432.587 bytes raw y 153.089 gzip estimados, cero fallos.
- `test:physics` pasó **1/1** en Chromium/SwiftShader con Rapier optativo.

La detección de ataques, daño, KO y presentación siguen en `Game.collide`; la colisión arena/chasis y eventos de contacto del adaptador físico aún necesitan paridad por motor.
