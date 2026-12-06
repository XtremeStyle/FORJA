# FORJA 0.29 — selección de contactos cuerpo a cuerpo

**Estado:** elegibilidad y arco de ataque de cada piloto están aislados de la presentación.

## Cambios

- `selectMeleeContacts` verifica vida, vuelco del atacante, cooldown, carga, input sostenido y ángulo en ±1,3 radianes.
- La elegibilidad es individual: un atacante bloqueado no cancela el golpe válido del rival. `Game.collide` conserva colisión, daño, estadísticas y efectos.
- Cuatro pruebas nuevas cubren el arco, simultaneidad y restricciones de cada atacante.

## Verificación

- Unitarias: **144/144**; arena/replay/cinemática: **28/28**; nueve regresiones legacy pasaron.
- Build y auditoría `dist`: aprobados; 68 archivos, 4.632.171 bytes raw y 1.611.411 gzip estimados.
- Auditoría `public`: 85 archivos, 432.993 bytes raw y 153.246 gzip estimados, cero fallos.
- `test:physics` pasó **1/1** en Chromium/SwiftShader, con vuelco, recuperación y lifecycle Rapier.

La lectura de input, la física de pareja, aplicación del impacto y reacciones siguen coordinadas desde `Game`; el adaptador físico aún no emite eventos de contacto autoritativos.
