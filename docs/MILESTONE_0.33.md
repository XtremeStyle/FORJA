# FORJA 0.33 — gestión térmica del turbo

## Cambios

- El turbo acumula 34 puntos de calor por segundo; al alcanzar 88% queda bloqueado. Sin turbo, el motor enfría 18 puntos por segundo y solo vuelve a admitir impulsos al bajar a 42%.
- Se expone la transición térmica desde el paso fijo de piloto hasta la presentación. El sobrecalentamiento se anuncia por el canal de subtítulos/voz existente.
- Arena muestra una barra «CALOR MOTOR» por robot, también con telemetría compacta en móviles. Alerta «CALOR ALTO» y bloqueo con «TURBO BLOQUEADO · ENFRIANDO»; el medidor publica el valor accesible `aria-valuenow`.
- La guía de controles, landing y hub explican el calor y la sobrecarga de arena.
- Reset de ronda y knockout de entrenamiento reinician el estado térmico. Se añadieron pruebas del umbral, la histéresis y el desbloqueo.

## Verificación

- Unitarias estrictas: **159/159**, cero fallos, errores, cancelaciones, skips o TODO.
- Build Angular/Vite y auditoría de publicación: **71 archivos**, 4.649.609 bytes raw, 1.617.105 gzip estimados, presupuesto aprobado.
- Bundle de Arena actualizado; el portal y la arena responden HTTP 200 en `http://192.168.1.16:4200/` y `/arena/index.html`, y el runtime servido contiene la interfaz térmica.
- El smoke `test:browser` no se completó: su URL por defecto `127.0.0.1:4200` rechazó conexión mientras el servidor está ligado a `192.168.1.16:4200`. No se generaron capturas. Reintentar solo si hace falta y redirigir sus archivos de captura fuera del repositorio; el titular no quiere capturas o videos nuevos.
- No se afirma validación de juego manual ni GPU/teléfono físicos. La aplicación queda ejecutándose para revisión local.
