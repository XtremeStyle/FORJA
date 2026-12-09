# Guía de evaluación de FORJA

Sigue el [inicio rápido](../README.md) con una base de prueba. El recorrido presenta Java y programación orientada a objetos, SQL, API REST, Angular y pruebas de integración en una sola aplicación.

| Recorrido | Evidencia observable |
| --- | --- |
| Jugar como invitado | Arena con entrenamiento, IA, partida local y campaña. Ajustes táctiles, teclado y movimiento reducido. |
| Registrar un piloto e iniciar sesión | Validación Angular y Java, contraseña derivada con PBKDF2 y sesión persistente en PostgreSQL. Recargar el centro conserva la cuenta. |
| Guardar un diseño en Taller | Crear, consultar, actualizar y eliminar un diseño. La cuenta propietaria se obtiene del servidor. |
| Resolver «Primer circuito» | Agregar los bloques `R F F L F F F`. Java verifica el recorrido y registra 100 XP una vez. |
| Abrir Carrera y Championship | Misiones derivadas de los circuitos completados. Las marcas verificadas se comparten únicamente tras optar por publicar el alias. |
| Probar Duelo online | Abrir una cuenta distinta en una ventana privada. Crear e ingresar con el código. Un piloto puede volver a conectarse mientras la sala exista. |
| Consultar API y migraciones | Abrir [OpenAPI local](http://127.0.0.1:8081/swagger-ui.html) y revisar V1–V14 en [las migraciones](../backend/src/main/resources/db/migration/). |

La campaña y los combates de exhibición no conceden recompensas verificadas. La rúbrica oficial del curso se puede cotejar con la [matriz académica](AULAS_DE_CIUDAD.md). El [manual de despliegue](DEPLOY.md) cubre la configuración que solo se usa en el servicio público.
