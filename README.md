# FORJA Bot League

Proyecto académico de Aulas de Ciudad. Diseña un robot, pruébalo en la Arena y programa sus recorridos en la Academia. La pantalla de entrada permite iniciar sesión o jugar como invitado. El recorrido de los modos está en el Centro de juego. La cuenta de piloto permite guardar diseños, sincronizar progreso y abrir duelos online.

![Portada de FORJA con el modelo 3D de Atlas](docs/media/forja-portada.png)

## Inicio rápido

Requiere Docker con Compose y conexión a internet para la primera compilación.

1. Copia `.env.example` como `.env` y asigna una contraseña para la base local.
2. Ejecuta `docker compose up --build portal` en la raíz.
3. Abre [FORJA en el equipo local](http://127.0.0.1:8081). Registra una cuenta de revisión con un correo de prueba.

Para terminar, presiona Ctrl+C y ejecuta `docker compose stop portal database`. Los guardados se mantienen en PostgreSQL hasta que decidas eliminar su volumen.

## Recorrido de evaluación

- **Arena.** Empieza en Entrenamiento. La campaña añade seis capítulos y una decisión opcional al llegar al último. También hay duelo local y copa. La consola de pista muestra cómo la banda sonora cambia de arreglo según el combate. El visor del hangar gira con arrastre, flechas y la tecla Inicio para centrarlo. La terminal de mantenimiento de la campaña contiene una pista sobre un contrato sellado.
- **Taller.** Personalización, prueba en vista 3D y descarga de los modelos de chasis.
- **Academia.** Ordena bloques, ejecuta el circuito de corrido o paso a paso y corrige el bloque que provocó el fallo. El navegador guarda el borrador por circuito en la pestaña. Spring valida las completaciones guardadas.
- **Duelo online.** Dos cuentas de piloto, un código de sala y una partida sincronizada por WebSocket.

El perfil del autor está en [Sobre el desarrollador](http://127.0.0.1:8081/about) del portal local.

## Evaluación y código

| Componente | Ubicación |
| --- | --- |
| Portal Angular, TypeScript y Tailwind | [frontend/src](frontend/src/) |
| Juego, escenas y modelos 3D | [frontend/public](frontend/public/) |
| API REST, autenticación y duelos WebSocket | [backend/src/main/java/dev/forja](backend/src/main/java/dev/forja/) |
| Migraciones SQL de PostgreSQL | [backend/src/main/resources/db/migration](backend/src/main/resources/db/migration/) |
| Pruebas y herramientas de verificación | [tests](tests/), [scripts](scripts/) y [GitHub Actions](.github/workflows/check.yml) |

- [Arquitectura del proyecto](docs/ARCHITECTURE.md)
- [Guía para la evaluación](docs/EVALUACION.md)
- [Despliegue de la aplicación completa](docs/DEPLOY.md)
- [Resultados de la validación](docs/VALIDACION_FINAL.md)
- [Seguridad y alcance](SECURITY.md)
- [Historial de desarrollo](docs/MILESTONE_0.52.md)

## Desarrollo y verificación

Arranca `docker compose up --build database api` y ejecuta `npm ci` y `npm start` en `frontend`. El servidor de desarrollo está en [localhost:4200](http://localhost:4200) y reenvía las llamadas de la API y WebSocket a Spring.

`scripts/check_release.sh` construye y verifica la imagen de publicación con HTTPS, PostgreSQL temporal y Chromium. Requiere Node 22, OpenSSL y las dependencias instaladas en `frontend`. GitHub Actions también ejecuta los controles de dependencias y las pruebas estrictas de Java y JavaScript.

## Audio

El juego sirve el motor FORJA Audio 1.4.0 desde `/assets/forja-audio/1.4.0/`. El manifiesto fija su SHA-256 y enumera nueve partituras y 42 efectos disponibles. La Arena prepara la pista durante la cuenta regresiva y suma capas conforme sube la presión del combate. Taller y Academia tienen música opcional. Si el navegador requiere interacción, la apertura intenta sonar con el primer gesto mientras sigue visible.

## Créditos

La portada usa vistas renderizadas desde los GLB de la colección. Se regeneran con `node frontend/scripts/render-chassis.mjs` tras instalar las dependencias del frontend. La fuente Barlow Condensed se sirve localmente bajo la [SIL Open Font License](frontend/public/assets/fonts/OFL-Barlow.txt).

[XtremeStyle en GitHub](https://github.com/XtremeStyle)
