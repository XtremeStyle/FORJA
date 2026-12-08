# FORJA Bot League — Etapa 13 / Engineering Release

El estado actual es el [hito 0.52](docs/MILESTONE_0.52.md). Incluye la reconstrucción de campaña, duelos online, diez chasis, Scroll Motion compartido y la [imagen de un solo origen](docs/DEPLOY.md). Las secciones de Etapa 13 conservan su contexto histórico.

Entrega acumulativa 0.13.0 — portal, arena multiplataforma, taller, academia, carrera con progreso SQL y audio procedural. Proyecto académico Aulas de Ciudad. El objetivo es una aplicación web multiplataforma, no un ejecutable ligado a Windows. El portal nuevo no depende del antiguo LocalStorage para autenticar cuentas.

## Revisión jugable actual

En el entorno local activo, abre [Arena FORJA](http://192.168.1.16:4200/arena/) para la ruta estable. El prototipo de física Rapier se activa con [Arena + Rapier experimental](http://192.168.1.16:4200/arena/index.html?physics=rapier). Rapier se descarga solo al comenzar una partida con ese parámetro; mantén la ruta estable para una partida de referencia. Esta dirección es una IP privada de la sesión actual y puede cambiar al reiniciar el servidor. El motor Rapier aún no está seleccionado para producción.

## Inicio para Codex

**Paquete final de traspaso:** leer `PROMPT_CODEX.md` y `docs/TRANSFER_AUDIT.md`; verificar `sha256sum -c MANIFEST.sha256` desde la raíz extraída. La puerta de calidad exige todas las pruebas unitarias ejecutadas y aprobadas, sin omitidas, canceladas, TODO ni errores. Una suite no ejecutada no pasa. Las instrucciones actuales de esos documentos prevalecen sobre las notas históricas.

Leer `CODEX_START_HERE.md`, `AGENTS.md`, `docs/ENGINE_DECISION.md` y `docs/AULAS_DE_CIUDAD.md`. Este checkpoint local no es una release pública. El motor definitivo se elegirá comparando PlayCanvas + Rapier, PlayCanvas + Ammo y Three.js + Rapier; no se ha instalado ninguno aquí.

Ejecutar `python3 scripts/check_local.py` para reconstruir y probar la revisión, con bases SQL desechables y un directorio nuevo de evidencias. `--browser` añade las pruebas de portal y arena mediante puente; `--http-only modules intelligence championship` permite repetir esas suites tras reconstruir.

## Revisión inmediata (sin npm ni Maven)

1. Extrae **todo** el ZIP.
2. Instala Java 21 si no está disponible (`java -version`). No se necesita Node para ejecutar la revisión empaquetada.
3. Windows: doble clic en `REVISAR_WINDOWS.cmd`. Linux/macOS: `sh REVISAR.sh`.
4. Abre **http://127.0.0.1:8787** cuando aparezca `FORJA preview`. La aplicación se sirve solo en loopback; no exponerla a internet. Ctrl+C detiene el servidor.

La revisión local utiliza un adaptador HTTP de Java 21, el **mismo AuthService, JDBC y migración** de la arquitectura objetivo, una base SQL embebida HSQLDB y HTML generado desde los templates Angular. No es el build Angular ni el runtime Spring Boot. El archivo de datos se crea bajo `.local/` en el equipo del usuario; no se incluye una base poblada en el ZIP. La biblioteca HSQLDB 1.8 disponible en el entorno es antigua y está restringida a esta revisión local; **no es una opción de producción**. El JAR compilado contiene bytecode Java y necesita un runtime Java 21. El usuario final de la web publicada no necesitará Java ni ninguna instalación.

### Cuentas de prueba locales

Se inicializan de forma idempotente solo con la opción `--demo` de la revisión local. No se crean en producción.

| Usuario | Contraseña |
|---|---|
| atlas_demo | Forja-Atlas-26! |
| lynx_demo | Forja-Lynx-26! |
| volt_demo | Forja-Volt-26! |
| specter_demo | Forja-Specter-26! |

También puedes crear una cuenta local, cerrar sesión y volver a ingresar. No uses una contraseña real que reutilices en otros sitios. El correo aún no se verifica, y no existe recuperación de contraseña ni envío de emails en esta etapa. El modo invitado abre el centro y permite jugar a Arena Lab 02. Las partidas son locales y no generan una clasificación competitiva verificada. Iniciar sesión habilita guardar/cargar el chasis P1, la arena y la dificultad favorita en SQL. Workshop, Academy y Career están disponibles en esta revisión; ver novedades de etapas 03–05.

## Arquitectura objetivo (pendiente de build externo)

- `frontend/`: Angular 21.2, TypeScript, rutas lazy, componentes standalone, HttpClient, formularios, signals, Tailwind 4.1.10, SVG propios y sprite Font Awesome (licencias en docs). La lógica de validación compartida por el adaptador de revisión tiene pruebas Node. Los componentes Angular son reales y no inyectan el HTML de V5.
- `backend/`: Java 21, Spring Boot 3.5.16 (versión declarada pendiente de resolución), Spring Security, JDBC, PostgreSQL, Flyway, OpenAPI/Swagger, JUnit. Interfaces del dominio, DTO, servicios, repositorio, excepciones, inyección de dependencias.
- `preview/`: adaptador independiente de HTTP y empaquetado de revisión; comparte el núcleo Java y las plantillas, no sustituye la arquitectura de producción.
- `frontend/public/arena/`: nuevo hangar y HUD, entrenamiento, controles multitáctiles, radar, narración opcional y ajustes de rendimiento, con módulos ES separados. Se carga solo al entrar.
- `frontend/public/legacy/`: motor tridimensional compartido (WebGL y respaldo por CPU), física arcade y reglas de V5, con cambios compatibles de control y rendimiento. No se ha migrado todavía a Three.js/Rapier.
- `backend/.../pilot/`: servicio, repositorio JDBC e interfaz de configuración favorita; migración SQL V2 y controlador REST protegido.
- `tests/`, `evidence/`: pruebas y capturas realmente realizadas. `docs/` documenta la etapa, el despliegue y las reglas de seguridad.

## Construcción oficial (requiere red, npm, Maven o Docker)

1. Copia `.env.example` como `.env` y asigna una contraseña exclusiva para PostgreSQL local.
2. `docker compose up --build` (PostgreSQL y API Spring; API en 8080).
3. En `frontend/`: `npm install`, `npm run test:unit`, `npm start`. Abre http://localhost:4200. El proxy de desarrollo conserva el origen.
4. `npm run build` genera `dist/forja/browser`. `mvn -B -f backend/pom.xml clean verify -DfailIfNoTests=true` seguido de `python3 scripts/check_junit_reports.py backend/target` desde la raíz compila, ejecuta y audita las pruebas JUnit cuando las dependencias estén disponibles.

En este entorno no existe Maven y DNS bloquea npm/Maven Central. Por tanto, **no se han ejecutado el build de Angular, el build Spring Boot, Docker, el driver PostgreSQL ni Flyway en PostgreSQL**. No hay `package-lock.json` generado: debe generarse, revisarse y versionarse en el primer entorno conectado, y luego usar `npm ci`. No presentar la arquitectura objetivo como desplegada ni lista para producción hasta pasar los gates de `docs/QUALITY_GATES.md`.

## Pruebas de revisión reproducibles

- `sh RECONSTRUIR_PREVIEW.sh` (JDK 21 + Node): regenera la vista, recompila el núcleo Java y ejecuta el runner de dominio y SQL.
- `cd frontend && npm run test:unit` (sin dependencias para esta suite concreta).
- `node tests/legacy/powerups.mjs` desde raíz.
- Con el servidor de revisión en marcha y una base temporal de prueba: `python tests/http_integration.py` (Python estándar); `python tests/browser_review.py` y `python tests/legacy_guest.py` requieren Playwright y Chromium. Estos últimos utilizan un puente de revisión porque el sandbox bloqueó navegar a URL locales; las respuestas de la API provienen del Java real. No usar los tests HTTP contra datos personales o una instancia de producción.

La primera prueba HTTP y las pruebas de navegador usaron bases distintas fuera del entregable. Las capturas fueron tomadas en Chromium de las vistas generadas, no de un build Angular. No se ha probado en un móvil físico, iOS/Safari ni Windows. No se han medido FPS en GPU real para la nueva arquitectura.

## Hosting y próximos pasos

`netlify.toml`, `render.yaml`, `docker-compose.yml`, Dockerfile y `.github/workflows/check.yml` preparados. Véase `docs/DEPLOY.md`. No se ha creado un repositorio remoto, servicio ni URL pública. Las cuentas de hosting y sus cuotas son dependencias externas.

La puerta de producción continúa siendo validar la arquitectura oficial Angular + Spring/PostgreSQL y el hosting; además, migrar el renderer y la física a Three.js/Rapier. Arena Lab 02 permite jugar y validar la experiencia multiplataforma mientras se resuelve esa dependencia.

## Novedades de la Etapa 02

- Joystick analógico táctil con zona muerta y botones simultáneos; dos jugadores en modo local. Pausa y pérdida de foco limpian las entradas.
- Selección de cuatro chasis 3D, tres arenas y tres niveles de IA; tutorial de cuatro objetivos evaluados por telemetría.
- Radar en vivo, indicadores de los cuatro módulos, daño, partículas, reacciones, narración por voz opcional (dependiente de voces disponibles) y guía de controles.
- Frecuencia física fija de 60 pasos/s, render limitado a 30/60 FPS o automático, calidad adaptable, partículas acotadas y movimiento reducido. No se garantiza FPS universal.
- Favoritos: GET y POST `/api/pilot/loadout` con sesión válida, propietario deducido del token, validación de identificadores y persistencia SQL. Las preferencias gráficas son locales por dispositivo.
- 15 capturas nuevas en `evidence/etapa02/`, capturadas en Chromium del código ejecutado con puente HTTP real. Modo móvil simulado, no dispositivos físicos. El renderer observado fue CPU 3D; las capturas no muestran Three.js, Rapier ni un build Angular.

### Pruebas de etapa 02

`node --test tests/arena/units.mjs` (11 pruebas). `sh RECONSTRUIR_PREVIEW.sh` (24 de identidad y 12 de favoritos Java/SQL). `python tests/arena/loadout_http.py http://127.0.0.1:8787` (17 comprobaciones; requiere base temporal limpia y cuentas demo). `python tests/arena/browser.py http://127.0.0.1:8787` (29 comprobaciones, Playwright/Chromium; usa base temporal). No ejecutar las pruebas HTTP contra datos personales. Las evidencias y resultados reales se incluyen en el ZIP.

La infraestructura de hosting está preparada pero no desplegada. Los builds Angular/Spring y el motor Three/Rapier permanecen bloqueados por la descarga de dependencias. El adaptador local no es un servidor productivo.


## Novedades de etapas 03 y 04

- Workshop `/workshop/index.html`: cuatro chasis, seis pinturas, vista 3D, hasta cinco diseños por cuenta, crear/listar/editar/eliminar en SQL. Invitados pueden experimentar y transferir pintura/chasis a la arena. Solo acabado cosmético; no cambia stats ni equipamiento. V3 migration.
- Academy `/academy/index.html`: tres circuitos abstractos, bloques F/L/R, simulación visual, colisión, límites y verificación Java. XP 100/150/200 por reto único, nivel calculado en servidor, persistencia SQL V4. Práctica sin cuenta. No es todavía Blockly ni un editor de robots completo.
- `/about`: selección provisional de perfil académico/técnico; nombre y enlaces públicos requieren confirmación.
- `AGENTS.md`, `docs/CODEX_HANDOFF.md`, `docs/DEVELOPER_CONTEXT.md`: instrucciones acumulativas de continuación, contexto profesional, requisitos, pendientes y limitaciones. Revisar privacidad antes de publicar.

### Pruebas nuevas

`sh RECONSTRUIR_PREVIEW.sh` ejecuta 24 identidad + 12 favorito + 19 taller + 20 academia. `node --test frontend/tests/*.test.mjs` (21), `node --test tests/arena/units.mjs` (11), `node tests/legacy/powerups.mjs` (9 grupos). En base desechable con `--demo`: `python tests/workshop/http_integration.py http://127.0.0.1:8787` (24); `python tests/academy/http_integration.py http://127.0.0.1:8787` (22). Usar bases nuevas para suites que esperan progreso inicial vacío; no ejecutar sobre datos personales. Playwright: `tests/workshop/browser.py` y `tests/academy/browser.py` (17 y 15 verificaciones), `tests/workshop/arena_handoff.py` (3). Los puentes de navegador usan la API Java real, no el runtime Spring ni navegación nativa. Capturas nuevas `evidence/etapa03` y `evidence/etapa04`.

### Estado de producción

El backend Spring/Angular y PostgreSQL todavía no están compilados o probados aquí. No hay hosting ni URL pública. Dockerfile y Maven usan nombre estable `forja-api.jar`. Workshop/Academy son módulos ES estáticos integrados por rutas/enlaces; migración a Angular/TypeScript y Three/Rapier sigue pendiente. La siguiente entrega deberá preservar las regresiones y consolidar esos requisitos.


## Etapa 05: Career & Soundscape

- Career `/career/index.html`: cuatro misiones verificadas basadas exclusivamente en completaciones de Academy, cuatro títulos/insignias cosméticos, inventario persistente, estado de cuenta, XP, nivel y barra de progreso. `GET /api/career`, `POST /api/career/claim` con `{mission}`. V5 SQL añade una PK única por piloto/misión. Reclamar no incrementa XP, no altera atributos ni crea un ranking. Reintento/concurrencia y aislamiento de cuenta comprobados. Invitados consultan catálogo sin falsa experiencia.
- `legacy/audio.js`: síntesis original Web Audio por capas, 14 efectos discretos, motor continuo según conducción/carga, una banda sonora procedural de tres voces según fase/intensidad, paneo estéreo moderado por jugador, compresor, límite de 8 grupos de efectos y liberación de nodos. Un contexto por partida; pausa, mute, volumen y ajustes independientes de música, voz, motor y partículas. No usa archivos de música externos ni descargas de audio. No es sonido espacial multicanal IMAX ni música orquestal; el objetivo es dirección cinematográfica, pendiente de diseño sonoro y escucha en hardware real.
- Arena: presentación de pilotos por nombres y colores seleccionados dentro de la cuenta regresiva ya existente, no agrega espera ni tapa el combate activo. Mantiene movimiento reducido. Narración con nombres y módulos; depende de Web Speech y voces instaladas. No hay nuevo motor Three.js/Rapier en esta entrega.
- `evidence/etapa05/FORJA_Audio_Preview.wav`: montaje de los 14 efectos efectivamente renderizados mediante OfflineAudioContext de Chromium, a 24 kHz estéreo (1 s por efecto más 0,2 s de silencio). Orden en `audio-render.txt`. Es una prueba de síntesis, no una captura del altavoz o de la música en partida. No se sirve en la web; se incluye únicamente como evidencia. `audio-metrics.json` contiene picos/RMS y pruebas de motor/score; no son evaluación perceptual.
- Para reproducir: `sh RECONSTRUIR_PREVIEW.sh` (91 comprobaciones Java/SQL acumuladas, incluida Career 16); `node --test frontend/tests/*.test.mjs` (28); `node --test tests/arena/units.mjs` (11); `node tests/legacy/powerups.mjs` (9 grupos). Con preview y **bases temporales nuevas**, `python tests/career/http_integration.py http://127.0.0.1:8787` (19), `python tests/career/browser.py http://127.0.0.1:8787` (9), `python tests/career/audio_render.py` (requiere Playwright y Chromium). Los logs de 05 distinguen pruebas ejecutadas e interrupciones; el navegador usa puente a la API real, no navegación nativa. No ejecutar pruebas contra una cuenta o DB real.
- Continúa pendiente: stack Angular/Spring/PostgreSQL compilado y desplegado, Three.js/Rapier, modelos optimizados, efectos de sonido artísticamente finales, narración verificada en dispositivos, equipamiento virtual con compatibilidad, ranking verificado, online, editor avanzado y segundo juego. No se declara optimización perfecta, sonido cinematográfico final ni compatibilidad universal.

## Etapa 06: Game-first & Identity

El centro de juego se reorganiza como launcher panorámico con una acción principal y navegación de cuatro destinos, con una paleta menos saturada y menos etiquetas técnicas. Se conserva el Scroll Motion de la portada, los controles táctiles y el motor de audio original. El hangar adopta una jerarquía más sobria sin modificar el combate.

Nuevo módulo `/equipment/index.html`: cuatro placas y tres firmas cosméticas con vista previa, desbloqueo tras reclamar misiones y selección guardada en SQL. La API requiere sesión y valida ambos slots y disponibilidad. No modifica atributos de combate; su uso durante la presentación de partidas queda pendiente. Pruebas: `sh RECONSTRUIR_PREVIEW.sh` (109 comprobaciones acumulativas Java/SQL), `node --test frontend/tests/*.test.mjs` (34), `python tests/equipment/http_integration.py http://127.0.0.1:8787` (19) y `python tests/equipment/browser.py http://127.0.0.1:8787` (10), con base desechable. Las nuevas capturas y registros están en `evidence/etapa06/`. El runtime de revisión sigue siendo Java/JDBC y HTML generado a partir de plantillas Angular; los builds oficiales y el despliegue no se han verificado. El arte del launcher es SVG, no un modelo de la nueva escena 3D.
La regresión final de Arena completó 33 comprobaciones del navegador después del rediseño, sin errores JavaScript reportados. La evidencia de etapas previas se conserva como histórico, no como capturas actuales.


## Etapa 07: Opening & Secure Entry

Apertura SVG/CSS de 2,7 s con cierre automático, omisión, repetición y preferencia de movimiento reducido; no descarga vídeo ni sonido. Login con estados de envío, errores de conexión y recuperación; rotación de sesión transaccional. El registro SQL, las cuentas demo y el invitado continúan disponibles. Evidencias y resultados de la etapa anterior en `evidence/etapa07/`.

## Etapa 08: Combat Theatre

- `legacy/replay.js`: buffer visual en RAM, muestreo nominal de 10 Hz más impactos y cierre de ronda; hasta 80 muestras recientes y hasta 80 del momento destacado, 20 partículas por muestra. Guarda el mayor incremento de daño observado en un paso y hasta 3 segundos previos/2 posteriores disponibles de la misma ronda. No hay grabación de vídeo, reproducción de entradas, almacenamiento persistente, XP ni API de repetición. Al pausar una práctica o terminar un duelo, abrir **Ver repetición**. El visor aislado utiliza el mismo renderizador 3D con cámara de seguimiento, reproducción 0,75×, pausa y búsqueda; sin simulación ni efectos de audio adicionales. No sustituye una repetición competitiva autoritativa.
- Resultado final: nombres y puntuaciones de ambos pilotos, cuatro estadísticas simétricas, revancha y retorno al hangar. Los resultados siguen siendo locales, no alimentan una clasificación ni conceden recompensas verificadas.
- Rendimiento: el combate cancela su solicitud de animación al pausar, reinicia la programación al continuar y no acumula tiempo de la pausa. El visor del hangar se suspende cuando no intersecta el viewport, la pestaña está oculta o se pide movimiento reducido. Resize/Intersection/Mutation observers se liberan al destruir la vista. El visor de repeticiones limita su actualización a ~15 FPS, se pausa al ocultar pestaña y libera sus recursos al salir. La resolución de la repetición es independiente de la simulación; no se promete 15 FPS en toda GPU/CPU.
- `npm run audit:public` comprueba solo `frontend/public`; el build Angular ejecutará `audit-publish.mjs --dist` sobre `dist/forja/browser`. Presupuesto actual 1,5 MiB público y 6 MiB compilado, además de budgets Angular. Son límites de esta fase, no la cuota del hosting ni una medición de tráfico de usuario. Para modelos nuevos, justificar cambios y mantener carga diferida. No se publican evidencias, pruebas, documentación privada, archivos ZIP ni JAR.
- El ZIP conserva todo el histórico de evidencias por decisión del titular, fuera de `frontend/public` y `dist`. La medición local de `public` está en `evidence/etapa08/public-budget.json`: recursos de todos los módulos, no descarga inicial ni build Angular. No se verificó la salida `dist` porque npm/Maven no se resuelven en este entorno.
- Pruebas: `node --test tests/arena/units.mjs tests/arena/replay.test.mjs`; `node --test frontend/tests/*.test.mjs`; `node tests/legacy/powerups.mjs`; `npm run audit:public` en frontend. Para navegador y SQL, iniciar el preview con base **temporal**, cuentas demo y puerto local; `FORJA_ARENA_EVIDENCE=evidence/etapa08/final-arena python tests/arena/browser.py http://127.0.0.1:8787` y `python tests/arena/theatre_browser.py http://127.0.0.1:8787`. El resultado del segundo test se alcanza con pasos fijos acelerados y entradas reales de P1; no se fabrican puntos ni resultados. Evidencia visual desktop y móvil simulado en `evidence/etapa08/arena/`.

**Siguiente prioridad de Codex:** consolidar Angular/Spring/PostgreSQL y el hosting gratuito real, migrar a Three.js/Rapier sin perder comportamiento, diseñar modelos originales y un pipeline de recursos livianos. Ampliar equipo virtual, programación, misiones y clasificación verificable. Mantener autenticación funcional y segura, reproducción audiovisual, identidad, Scroll Motion, accesibilidad y controles móviles. No hay todavía hosting público, GPU física, recuperación de correo ni multijugador en línea.

## Etapa 09: Advanced Engineering

El laboratorio modular permite configurar movilidad y resistencia en diseños propios. El catálogo virtual, la titularidad, el presupuesto de tres puntos, los desbloqueos y la persistencia se validan en Java. V7 añade módulos por diseño. Las modificaciones de atributos se aplican únicamente al entrenamiento, no a duelos normales ni puntuaciones competitivas. Se conserva el visor 3D heredado y la configuración cosmética. Evidencia en `evidence/etapa09/`: 24 verificaciones Java/SQL nuevas, 23 HTTP, 16 de navegador y 6 de transferencia a entrenamiento. La optimización sigue sujeta a la migración gráfica definitiva.

## Etapa 10: Academy Intelligence & Steel Opening

- Academy tiene cinco circuitos; los tres originales conservan sus reglas. Dos nuevos desafíos ejercitan ciclos acotados y un sensor frontal simulado con decisión predefinida (camino libre: avanzar; bloqueado: girar). No es un editor Blockly ni programación de hardware. No ejecuta código arbitrario. Java valida independientemente el programa, con un máximo de dos niveles de anidamiento, 64 pasos expandidos y límites por desafío. V8 amplía la restricción de completaciones sin borrar progreso. XP de los dos retos nuevos: 200 y 250, concedidos una vez. No hay ranking antitrampas: una solución válida no demuestra autoría.
- El portal conserva su estructura y logotipo. La apertura conserva 2,7 s, incorpora acabado metálico CSS, 24 chispas temporales, y un nuevo SVG de ATLAS. El audio original sintetizado a 24 kHz se activa únicamente por gesto; segunda mezcla con pestillos, ruido filtrado de las guías, resonancias amortiguadas, un pequeño chirrido y dos discretos tintineos finales. No es una grabación de una puerta de acero; queda pendiente la evaluación auditiva en hardware. No se sirven audios ni vídeos de evidencia.
- El MP4 actualizado `evidence/etapa10/FORJA_Intro_Stage10.mp4` (3,75 s) usa fotogramas de la interfaz y PCM generado por la función real; `FORJA_Intro_Stage10_original.mp4` conserva la mezcla anterior. La primera visita puede ser silenciosa por política de autoplay; «Ver apertura» la repite con sonido si el navegador lo permite. Omitir o cerrar libera el audio y las partículas; movimiento reducido omite la intro.
- Pruebas de revisión: 157 comprobaciones acumulativas Java/SQL, 70 unitarias frontend, 18 unitarias arena, 9 grupos de regresión del motor, 21 HTTP de Academy Intelligence y 22 de Academy original, 16 de navegador Academy, 21 de navegador intro final; contrato de paridad de cinco catálogos y 254 programas (Java y JS). Los resultados corresponden al entorno local, no al build oficial de producción.
- Reproducir con `sh RECONSTRUIR_PREVIEW.sh`, `node --test frontend/tests/*.test.mjs`, `node tests/intelligence/parity.mjs` (tras reconstrucción Java), `python tests/intelligence/opening_browser.py`, `python tests/intelligence/opening_preview.py` (Chromium, Playwright y ffmpeg), y las suites HTTP/navegador `tests/intelligence/` con una base temporal limpia. No probar contra datos reales. El navegador utiliza un puente para la API local; las dimensiones móviles son simuladas.
- La auditoría `frontend/public` registra 365.943 bytes brutos y 128.475 bytes gzip estimados por archivo; el módulo intro está en `src`, por lo que ese número no representa el bundle Angular ni toda la descarga inicial. Las evidencias están fuera de producción.

**Próxima etapa:** Championship, con desafíos verificables y progresión; no declarar que los combates locales constituyen resultados competitivos verificados. Continuar hacia una release auditada y traspaso definitivo a Codex. El stack oficial, PostgreSQL, Three.js/Rapier, hosting, correo, seguridad y hardware real siguen pendientes.


## Etapa 11 — Championship

- Desde el centro, entra a Championship. Cinco pruebas de programación virtual reutilizan el simulador de Academy en un modo separado. Java calcula los pasos **ejecutados** y solo acepta recorridos que alcanzan el objetivo y cumplen las condiciones. Las marcas son personales y privadas inicialmente; no se genera XP adicional. La clasificación pública es opcional: guarda la preferencia explícitamente y puedes retirarla en cualquier momento. Solo muestra alias, circuitos resueltos y pasos acumulados, no email, ID o programa.
- La clasificación ordena por número de circuitos (descendente), luego por suma de mejores pasos (ascendente), con posiciones compartidas y 20 filas como máximo. No prueba autoría de un programa ni constituye un sistema antitrampas de partidas. Sin polling ni almacenamiento de historiales completos; máximo cinco marcas por piloto.
- Copa local en Arena: clasifica, juega semifinal y final contra IA Recluta, Veterano y Élite respectivamente, en arenas distintas. Cada duelo usa las reglas habituales al mejor de tres. Una derrota termina la copa; un empate permite repetir el mismo duelo. La copa se mantiene solo en memoria y no concede XP, inventario ni clasificación pública. No altera favoritos.
- V9 añade `championship_best` y `championship_public`. Pruebas reproducibles: `sh RECONSTRUIR_PREVIEW.sh`, `node --test frontend/tests/*.test.mjs`, `node --test tests/arena/units.mjs tests/arena/replay.test.mjs`, `node tests/legacy/powerups.mjs`. Para las pruebas HTTP/UI usar un servidor de revisión con **base temporal vacía** y `--demo`; pasar URL loopback completa a `tests/championship/http_integration.py`, `browser.py` y `cup_browser.py`. Ejecutar HTTP antes de browser en esa base. `tests/arena/browser.py` es la regresión general.
- Evidencias de esta etapa en `evidence/etapa11/`; capturas con cuentas demo y pruebas de transición de copa controladas. No son partidas de jugadores humanos, mediciones GPU física ni hosting de producción.

## Etapa 12 — Cinematic Experience

- Cabina de transmisión accesible, comentarios contextuales con prioridad, control independiente de voz, subtítulos y humor. Los comentarios usan eventos del motor, no modifican estadísticas ni física. La voz depende de la síntesis disponible en el navegador.
- Cuatro nuevos sonidos procedurales de activación (identidad de chasis), banda sonora de tres voces con progresión de acordes y atenuación musical durante la voz. Se preservan las 8 agrupaciones máximas de efectos, el mute y la pausa. La apertura aprobada de etapa 10 queda intacta.
- Transiciones de 180 ms entre hangar y combate, y hoja CSS común con View Transitions para navegación compatible. Las rutas Angular se preparan con `withViewTransitions`; ese build sigue sin ejecutarse. Navegación normal y movimiento reducido son fallbacks.
- Pruebas nuevas: `node --test tests/cinematic/units.mjs`; navegador local `python tests/cinematic/browser.py http://127.0.0.1:8787`; audio offline `python tests/cinematic/audio.py`. Para regenerar los efectos sin sobrescribir la evidencia antigua: `FORJA_AUDIO_EVIDENCE=evidence/etapa12 python tests/career/audio_render.py`. Evidencia completa en `evidence/etapa12/`.
- 393918 bytes raw, 139393 bytes gzip estimados del árbol público (65 archivos, auditoría sin fallos). Sin nuevas bibliotecas ni ficheros multimedia públicos. Los WAV son evidencia y no se sirven. Ver limitaciones de producción y QA en el handoff.

## Etapa 13: cierre Engineering Release

La entrega 0.13.0 conserva la aplicación de la etapa anterior y concentra las mejoras en ingeniería: auditoría de publicación probada, un comando reproducible de QA local con DB temporal por suite, versiones alineadas, protocolo comparativo de motores y documentación de continuidad. El resumen verificable está en `evidence/etapa13/release-summary.json`. Los gates de producción están abiertos. `CODEX_START_HERE.md` es la entrada principal para continuar en Omarchy. El histórico permanece dentro del ZIP, no en producción; antes de hacer público Git revisar privacidad, licencias y contenido.
