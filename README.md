# FORJA Bot League

Proyecto académico de Aulas de Ciudad. Diseña un robot, pruébalo en la Arena y programa sus recorridos en la Academia. La pantalla de entrada permite iniciar sesión o jugar como invitado. El recorrido de los modos está en el Centro de juego. Como invitado puedes entrenar, jugar duelos locales, probar diseños y resolver el primer circuito. La cuenta abre la campaña, la copa, los circuitos posteriores y el guardado de progreso.

![Portada de FORJA con el modelo 3D de Atlas](docs/media/forja-portada.png)

[![Quality gates](https://github.com/XtremeStyle/FORJA/actions/workflows/check.yml/badge.svg)](https://github.com/XtremeStyle/FORJA/actions/workflows/check.yml) [![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-1f6feb.svg)](LICENSE)

**Demo en línea:** [forja-api-btf1.onrender.com](https://forja-api-btf1.onrender.com) · **Versión 0.13.0** · Angular 21 · Spring Boot · PostgreSQL 17 · Java 21

## Jugar en línea

Abre **[FORJA en Render](https://forja-api-btf1.onrender.com)**. Puedes entrar como invitado o crear una cuenta. Si el servicio estaba en reposo, espera a que termine el arranque.

Las cuatro cuentas de revisión ya están creadas en esa instancia pública (ver [Revisión académica](#revisión-académica)); la cuenta 4 entra con el contenido completo desbloqueado.

## Inicio rápido en local

La forma más fácil: abre una terminal en la raíz del proyecto y ejecuta:

```bash
./INSTALAR.sh
```

Comprueba las herramientas necesarias (Docker con Compose, curl y git), ofrece instalarlas si faltan con el gestor de paquetes del sistema y, cuando todo está listo, arranca el proyecto completo. Si solo quieres saber si tu equipo está preparado, usa `./INSTALAR.sh --check`.

Si ya tienes las dependencias, puedes arrancar directamente:

```bash
./FORJA.sh
```

El ejecutable genera una contraseña local, compila el portal, arranca PostgreSQL y espera a que estén disponibles. Abre la URL que muestra al terminar. El puerto por defecto es [8081](http://127.0.0.1:8081). Si está ocupado, inicia con `FORJA_REVIEW_PORT=8082 ./FORJA.sh`.

Requiere Docker con Compose, Bash y curl. En Linux y macOS usa la terminal. En Windows usa Git Bash con Docker Desktop en modo de contenedores Linux. La primera compilación requiere internet.

Ejecuta `./FORJA.sh stop` para apagar el portal y la base. Puedes arrancarlos de nuevo con el mismo comando inicial y conservar tus guardados. Si ya tienes un archivo `.env`, el ejecutable usa su configuración.

## Recorrido de evaluación

- **Arena.** Empieza en Entrenamiento. La campaña añade seis capítulos y una decisión opcional al llegar al último. También hay duelo local y copa. La consola de pista muestra cómo la banda sonora cambia de arreglo según el combate. El visor del hangar gira con arrastre, flechas y la tecla Inicio para centrarlo. La terminal de mantenimiento de la campaña contiene una pista sobre un contrato sellado.
- **Taller.** Personalización, prueba en vista 3D y descarga de los modelos de chasis.
- **Academia.** Ordena bloques, ejecuta el circuito de corrido o paso a paso y corrige el bloque que provocó el fallo. El navegador guarda el borrador por circuito en la pestaña. Spring valida las completaciones y desbloquea el siguiente circuito. Los niveles pasados quedan disponibles para repetir.
- **Duelo online.** Dos cuentas de piloto, un código de sala y una partida sincronizada por WebSocket.

**Pista del sello IX.** En el hangar de la Arena, abre la terminal de mantenimiento y escribe `GHOST` para activar el Eco. Con el sello, el capítulo 6 ofrece el contrato de Lucifer. Puedes firmar a mano o con texto, estampar el sello para entrar al combate. La cuenta de revisión 4 puede abrir directamente Campaña → Entrar en pista.

*Ficción y parodia: Lucifer es un personaje ficticio inspirado en el imaginario del arcade de combates de robots, igual que el Eco de mantenimiento (GHOST), la Fundición IX o el contrato sellado. Todos los Easter eggs son bromas de ficción dentro del juego y no representan ni se vinculan con ninguna creencia, símbolo o práctica religiosa.*

El perfil del autor está en [Sobre el desarrollador](https://forja-api-btf1.onrender.com/about) (también disponible como `/about` en local).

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

El juego sirve el motor FORJA Audio 1.4.0 desde `/assets/forja-audio/1.4.0/`. El manifiesto fija su SHA-256 y enumera nueve partituras y 42 efectos disponibles. La Arena prepara la pista durante la cuenta regresiva y suma capas conforme sube la presión del combate. La música del menú continúa al pasar de la portada al Centro sin cuenta. El contrato usa «Pacto de Acero» en la distribución pública y admite una grabación local opcional en `frontend/public/assets/pact-score.mp3`. El combate de Lucifer tiene la partitura «El Último Titán». Taller y Academia tienen música opcional. Si el navegador requiere interacción, la apertura intenta sonar con el primer gesto mientras sigue visible.

## Créditos

La portada usa vistas renderizadas desde los GLB de la colección. Se regeneran con `node frontend/scripts/render-chassis.mjs` tras instalar las dependencias del frontend. La fuente Barlow Condensed se sirve localmente bajo la [SIL Open Font License](frontend/public/assets/fonts/OFL-Barlow.txt).

[XtremeStyle en GitHub](https://github.com/XtremeStyle)

## Revisión académica

En un entorno de revisión con base de datos dedicada, habilita las cuatro cuentas persistentes con:

```bash
./FORJA.sh --demo
```

| Correo de revisión | Contraseña sintética | Inicio |
| --- | --- | --- |
| `forja-demo-1@demo.forja.invalid` | `Forja-Demo-Acero-482!` | Campaña y Academia desde cero |
| `forja-demo-2@demo.forja.invalid` | `Forja-Demo-Pulso-619!` | Segunda cuenta para probar un duelo |
| `forja-demo-3@demo.forja.invalid` | `Forja-Demo-Volt-753!` | Cuenta independiente para guardados |
| `forja-demo-4@demo.forja.invalid` | `Forja-Demo-Sello-914!` | Campaña, Academia, chasis y recompensas completos. El contrato se abre directamente en la final. |

En la instancia pública no hace falta ejecutar nada: las cuatro cuentas ya existen. `./FORJA.sh --demo` solo es necesario en una base local nueva.

La creación de cuenta sigue disponible desde la portada y el inicio de sesión usa correo y contraseña. En el hangar, los cuatro chasis base están disponibles al comienzo. El resto se abre al superar los circuitos de Academia. Las cuentas de revisión se guardan con el mismo hashing que los registros normales y se conservan al reiniciar. El entorno público arranca con la creación de cuentas de revisión desactivada por defecto. Usa una base de datos y credenciales propias si habilitas una instancia de evaluación en línea.

[Informe técnico y ruta de los secretos](docs/PULIDO.md) · [Despliegue](docs/DEPLOY.md)

## Documentos de proceso

El trabajo se documentó con instrucciones de desarrollo asistido por IA, conservadas por trazabilidad: [AGENTS.md](AGENTS.md) (reglas del proyecto), [PROMPT_CODEX.md](PROMPT_CODEX.md) (encargo inicial) y [CODEX_START_HERE.md](CODEX_START_HERE.md) (continuidad). [docs](docs/) reúne arquitectura, despliegue, calidad, seguridad y los hitos.
