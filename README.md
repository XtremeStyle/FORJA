# FORJA Bot League

**Autor:** José Manuel Valencia Gallego · [XtremeStyle](https://github.com/XtremeStyle)  
Proyecto académico de Aulas de Ciudad (semillero de Quipux y la Universidad Católica de Oriente). Diseña un robot, pruébalo en la Arena y programa sus recorridos en la Academia. La pantalla de entrada permite iniciar sesión o jugar como invitado. El recorrido de los modos está en el Centro de juego. Como invitado puedes entrenar, jugar duelos locales, probar diseños y resolver el primer circuito. La cuenta abre la campaña, la copa, los circuitos posteriores y el guardado de progreso.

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

El ejecutable genera una contraseña local, compila el portal, arranca PostgreSQL y espera a que estén disponibles. Al terminar imprime la dirección para abrirlo.

### Requisitos

- Docker con el complemento Compose, Bash, curl y git.
- Linux o macOS: terminal normal. Windows: Git Bash con Docker Desktop en modo de contenedores Linux.
- La primera compilación descarga imágenes y dependencias, así que necesita internet.

### Pasos

1. Abre una terminal en la raíz del proyecto.
2. Ejecuta `./INSTALAR.sh` (instala lo que falte y arranca) o `./FORJA.sh` si ya tienes todo.
3. Espera el mensaje de disponibilidad y abre en el navegador **http://127.0.0.1:8081**.
4. Entra como invitado o crea una cuenta. Para revisar las cuentas de prueba, arranca con `./INSTALAR.sh --demo` o `./FORJA.sh --demo` (ver [Revisión académica](#revisión-académica)).
5. Para parar: `./FORJA.sh stop`. Volver a arrancar conserva los guardados.

Si el puerto 8081 está ocupado, usa `FORJA_REVIEW_PORT=8082 ./FORJA.sh` y abre esa dirección. Si ya existe un archivo `.env`, el ejecutable usa su configuración.

### Revisión sin Docker (solo navegador virtual)

Si tienes Java 21 y Node 22, `REVISAR.sh` (Linux/macOS) levanta el adaptador de revisión con base SQL embebida en **http://127.0.0.1:8787** sin compilar Angular ni Spring (la primera vez construye el adaptador). No sustituye al despliegue real.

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

## Alcance y limitaciones

FORJA es un **prototipo funcional y jugable**, no un producto terminado. La entrega demuestra el recorrido completo y la arquitectura de la aplicación, pero quedan límites conocidos y documentados:

- **Motor gráfico.** La Arena usa el renderizador propio actual. Three.js y Rapier existen como alternativas experimentales; no se ha seleccionado ni migrado un motor definitivo.
- **Equilibrio.** Los diez chasis se ajustaron con simulaciones de IA, no con partidas de jugadores humanos. Puede variar la percepción de ventaja entre chasis.
- **Dispositivos.** Las pruebas de interfaz móvil son emulación de navegador; no se han probado teléfonos físicos, iOS/Safari ni Windows.
- **Duelos online.** Las salas viven en memoria de una sola instancia: se pierden al reiniciar el servicio y no hay servidor autoritativo con reconexión garantizada.
- **Clasificación.** Las marcas de Championship son personales y verificadas por el servidor, pero no constituyen un ranking competitivo antitrampas.
- **Hosting gratuito.** El servicio en Render puede entrar en reposo tras un periodo sin tráfico; la primera visita tarda en despertar. No se promete disponibilidad continua.
- **Audio.** La banda sonora es procedural original; la primera síntesis tarda unos segundos en hardware limitado y la voz depende del navegador.
- **Evidencias.** Las capturas y registros históricos de las pruebas se conservan en el paquete privado de entrega, no en el repositorio público.

Aun con esos límites, el proyecto cubre el recorrido completo de Aulas de Ciudad: Java y POO, SQL y PostgreSQL, API REST, Angular y TypeScript, pruebas automatizadas, seguridad de sesiones y despliegue en la nube. La documentación de cada límite y de su verificación está en [docs](docs/), con la matriz académica en [AULAS_DE_CIUDAD.md](docs/AULAS_DE_CIUDAD.md) y los gates en [QUALITY_GATES.md](docs/QUALITY_GATES.md).

## Documentos de proceso

El trabajo se documentó con instrucciones de desarrollo asistido por IA, conservadas por trazabilidad: [AGENTS.md](AGENTS.md) (reglas del proyecto), [PROMPT_CODEX.md](PROMPT_CODEX.md) (encargo inicial) y [CODEX_START_HERE.md](CODEX_START_HERE.md) (continuidad). [docs](docs/) reúne arquitectura, despliegue, calidad, seguridad y los hitos.
