# Arquitectura y reglas de identidad

## Versión actual

- `frontend/src/app` contiene el portal Angular con rutas diferidas, formularios tipados y un servicio de sesión compartido. El portal descarga la lógica del juego al abrir cada actividad.
- `frontend/public` contiene las vistas de juego que se sirven como módulos. Arena mantiene la preparación, simulación y presentación separadas. Las reglas portables en `frontend/src/app/arena` se compilan a los módulos que comparten el juego y la revisión local.
- `chapter-motion.js` dirige el encuadre del arte a partir del desplazamiento. Solo observa capítulos visibles, cancela su trabajo al salir y deja una lectura normal con movimiento reducido. El código se comparte entre Angular y la vista de revisión. La apertura se muestra una vez por pestaña y se puede repetir desde la portada.
- `furnace-trial.js` contiene las reglas del contrato opcional. `furnace-panel.js` presenta el estado y envía el resultado a la Arena. La mesa de relés solo ajusta el calor inicial de la primera ronda en la rama firmada y no asigna premios ni resultados del servidor.
- Spring Boot publica el portal, la API y el WebSocket desde un origen. Los servicios validan identidad y reglas. Los repositorios JDBC usan PostgreSQL con Flyway. HSQLDB corresponde al adaptador local de revisión.
- La Arena aplica histéresis a la presión de combate y mezcla cuatro capas de la pista con Web Audio. Las colisiones, las descargas y las habilidades emiten efectos dedicados.

## Identidad y sesiones

```
Angular (rutas, formularios, servicios) -> /api/* (mismo origen HTTPS)
                                      -> Spring MVC + Security
                                      -> AuthService -> AuthStore (interfaz)
                                      -> JdbcAuthStore -> PostgreSQL/Flyway
Review HTML + JS -> Java HttpServer loopback -> el mismo AuthService/JdbcAuthStore -> HSQLDB local
```

Decisión: JDBC y SQL explícito en la primera entrega, en lugar de añadir JPA sin validarlo. Permite utilizar el mismo repositorio y migración con dos motores y demostrar SQL, encapsulamiento, polimorfismo de interfaces e inyección. Evaluar Spring Data JPA para módulos de dominio futuros. No duplicar negocio entre adaptadores: el servicio es independiente de HTTP y de framework. No guardar contraseñas ni tokens en LocalStorage del portal. Los tokens aleatorios de 256 bits se almacenan como SHA-256 en SQL, se revocan al cerrar sesión y expiran a las 12 horas. Las contraseñas usan PBKDF2-HMAC-SHA256 con 600.000 iteraciones y sal por usuario. Se emplea una comparación en tiempo constante y un hash ficticio para identificadores inexistentes (excepto entradas estructuralmente inválidas). Consulta parametrizada y restricciones únicas en DB.

| Ruta | Método | Respuesta |
|---|---|---|
| /api/health | GET | 200 estado |
| /api/auth/register | POST | 201 Pilot, 400/409/429 |
| /api/auth/login | POST | 200 Pilot + cookie, 401/429 |
| /api/auth/me | GET | 200 Pilot, 401 |
| /api/auth/logout | POST | 204 revoca sesión y limpia cookie |

Mutaciones: JSON + X-Forja-Client: 1 + Origin exacto. API sin CORS abierto. Errores JSON `{code,message}`. La interfaz no confía en valores de cliente para autorización. El esquema contiene `pilots` y `pilot_sessions`, FK con borrado en cascada, índices de expiración y propietario. No se persisten resultados de juego de la V5. La base embebida local es una herramienta de validación, no un sistema productivo.

La ilustración SVG de Atlas es conceptual, no una captura 3D ni un plano físico. La arena de la V5 sigue incluida como experiencia independiente para invitados. El portal usa sprites de Font Awesome que ya estaban licenciados en V5; SVG de marca y hero diseñados para esta entrega. Los resultados de compilación y ejecución de la versión actual están en [Validación](VALIDACION_FINAL.md).

## Etapa 02: arena y preferencias

`/arena/index.html` se sirve como recurso estático independiente y carga sus módulos `app.js`, `input.js` y `experience.js`, compartiendo `legacy/engine.js`, `render3d.js` y `data.js`. Mantiene el ciclo de juego separado de Angular y no bloquea la carga del portal. La vista no es un componente Angular compilado. `TouchInput` encapsula estado por jugador y propiedad de punteros; el motor consume un proveedor de entrada y combina teclado/mandos/analógico. `Narrator` usa Web Speech de forma opt-in y limita repeticiones. Se conservan los controles de seguridad del portal.

`GET /api/pilot/loadout` devuelve configuración guardada o valores iniciales; `POST /api/pilot/loadout` reemplaza los tres campos permitidos. `LoadoutService` determina el dueño con `AuthService.me`, `Loadout.validate` comprueba valores y `JdbcLoadoutStore` ejecuta consultas parametrizadas. Migración V2 añade `pilot_loadouts` (FK a `pilots`, una fila por usuario, CHECK). No se acepta `pilotId` del cliente. La revisión local migra bases existentes al detectar la ausencia de la tabla; Flyway gestionará versiones en producción, pendiente de validación.

## Etapa 03: Workshop

`GET /api/workshop` lista solo los diseños del dueño; `POST /api/workshop/save` crea/actualiza un espacio; `POST /api/workshop/delete` elimina un espacio o devuelve 404. `Blueprint(slot,name,chassis,paint)` valida cinco slots, nombre normalizado NFC de 3–24 caracteres, cuatro chasis y seis acabados permitidos. `WorkshopService` resuelve propietario mediante sesión; `JdbcBlueprintStore` usa SQL parametrizado. V3 contiene PK compuesta y CHECK/FK. Los espacios son reemplazos explícitos, no un contador vulnerable a concurrencia. Invitados prueban sin persistir. El enlace a Arena lleva únicamente chasis y acabado de una allowlist; el color modifica la presentación de P1, no sus stats. No se guarda nombre personal en la URL. El garaje no incluye todavía equipamiento ni editor de geometría.

## Etapa 04: Academy

`GET /api/academy` entrega `{completed,xp,level}`; `POST /api/academy/complete` recibe `{challenge,program}`. El servidor resuelve la sesión y valida el DSL cerrado F/L/R, ciclos limitados y sensor frontal abstracto, sin evaluar código arbitrario. El catálogo Java y JS se compara por contrato. Seis circuitos incluyen el relevo de dos balizas ordenadas con ciclo obligatorio; V10 amplía las restricciones SQL sin borrar completaciones. Solo una solución válida registra la completación única por `(pilot_id,challenge_id)` y la XP se deriva de filas en SQL (máximo actual 1.200). Repetir no da puntos adicionales, fallar no persiste. El frontend simula el mismo recorrido, muestra el paso y las balizas activadas, y no controla la recompensa. La Academia es navegación virtual en cuadrícula, no un controlador físico ni programación de combate. Championship guarda mejores pasos por desafío, separado de XP. La graduación de Career conserva el criterio de los tres circuitos iniciales. Las cuentas invitadas pueden jugar sin persistencia.


## Etapa 05: Career y audio

`CareerService` consulta `CompletionStore` y `CareerStore` con el propietario resuelto por sesión. La misión elegible se deriva de un circuito específico o de los tres; `JdbcCareerStore` registra `(pilot_id,mission_id)` con PK/FK/CHECK (V5). Si el registro ya existe, devuelve un resultado idempotente. XP se deriva del catálogo de Academy, no de solicitudes o reclamos. `GET /api/career` expone el estado; `POST /api/career/claim` recibe únicamente `{mission}` y devuelve el estado actualizado. Seguridad Spring y preview usan el mismo servicio y reglas. La UI `career/` es una ruta estática, aún no un componente Angular.

`AudioFX` traduce eventos de partida a la interfaz del paquete FORJA Audio. `frontend/public/assets/audio-session.js` mantiene un contexto Web Audio por documento, coordina cambios de escena y activa el modo de combate cuando la pista y los efectos están preparados. La física conserva el paso fijo.

## Etapa 06: interfaz de videojuego y equipamiento cosmético

El launcher es un punto de entrada al juego, no un panel de administración: un único escenario panorámico y una acción principal, con accesos secundarios a Workshop, Academy, Career e Identidad. Paleta neutra grafito, marfil y ámbar; conservar los colores funcionales de robots y power-ups. La ilustración `atlas-cinema.svg` deriva del arte original y elimina líneas de anotación. No es una escena 3D. Los efectos de revelado de landing mantienen IntersectionObserver y la preferencia de movimiento reducido. No añadir animaciones continuas a la portada por defecto.

`frontend/public/equipment` contiene el catálogo de presentación, estado de previsualización y API del vestuario de piloto. `GET /api/equipment` devuelve `equipped` y catálogo con disponibilidad por cuenta; `POST /api/equipment` acepta exclusivamente `plate` y `signature`. Java valida el propietario desde la sesión, categorías, identificadores y misiones reclamadas; un desafío completado sin reclamar la misión no autoriza el equipamiento. `V6__pilot_equipment.sql` añade una selección por piloto con FK y restricciones. Las placas y firmas no modifican estadísticas ni se muestran aún durante la partida; la selección es real y persistente en la colección. No usar estos datos cosméticos como validación de resultados de arena.


## Combat Theatre 0.8: estado visual y ciclo de vida

`Game.update` (60 pasos/s) -> `ReplayBuffer.observe` (10 Hz + eventos) -> `clip()` local -> `createReplayView` -> `Game.render` con objeto de escena aislado. El renderer del visor se libera al cerrar. No se reutilizan objetos dinámicos del combate; el catálogo y geometría estática son compartidos de solo lectura. No se persisten los clips ni se envían al API. El ciclo principal cancela rAF al pausar; el preview de robot se programa solo cuando visible y animado. Los ajustes de calidad afectan solo el dibujo, no puntuación ni simulación.

Hosting: la única publicación Angular es `dist/forja/browser`. Auditoría de public y dist separada de las evidencias, archivos de revisión, backend y fuentes. El guard de tamaño del build complementa los presupuestos Angular; no es una medición de FPS o tráfico.

## 0.9/0.10: laboratorio virtual, DSL y apertura

V7 añade configuración de módulos por diseño con integridad referencial. El servidor valida identidad, presupuesto y desbloqueo; no se aceptan valores arbitrarios de atributos. Los módulos solo afectan el modo práctica. V8 amplía el conjunto permitido de desafíos de Academy preservando completaciones. `Challenge` y `VirtualProgram` (Java) comprueban el DSL de cuadrícula; `frontend/public/academy/challenges.js` simula el mismo contrato de forma local. `AcademyService` almacena únicamente completaciones verificadas y calcula XP/nivel; no recibe XP del cliente. El test de paridad usa el catálogo y las decisiones de los dos runtimes, no un parser compartido que oculte divergencias. Las instrucciones son abstractas y acotadas, sin evaluación de código arbitrario ni hardware.

`frontend/src/app/shared/intro.js` coordina la animación CSS de 2,7 s, 24 chispas temporales y el efecto `door` del paquete. Intenta usar Web Audio al montar la portada y vuelve a intentarlo con el primer gesto mientras la apertura siga visible.


## Championship (0.11, migration V9)

`Challenge.verifiedSteps` returns an empty result for a failed route, or its expanded validated step count; `completes` delegates to the same simulation, preserving Academy rules. `ChampionshipService` derives the owner from the session, validates the program, rate-limits mutations per account (30/minute in one process) and derives profile and standings from `ChampionshipStore`. `JdbcChampionshipStore` uses conditional atomic updates and a unique `(pilot_id,challenge_id)` key; first insert races retry the conditional update. This is validated on local SQL, still needs PostgreSQL concurrency tests. Visibility is a separate opt-in relation; absence means private, deleting the relation removes the alias while keeping private marks. FK cascades apply on pilot deletion.

| Route | Method | Authorization and body |
|---|---|---|
| /api/championship/leaderboard | GET | public, top 20 only, alias/rank/solved/totalSteps |
| /api/championship/me | GET | pilot session, own profile |
| /api/championship/submit | POST | pilot session + CSRF, challenge/program only |
| /api/championship/visibility | POST | pilot session + CSRF, visible yes/no |

Rank by solved descending, totalSteps ascending; handle key sorts equal scores deterministically but tied rows share rank. Do not award XP in league mode. Never imply verification of authorship or a competitive local combat outcome. No automatic public posting or polling. Verify free-tier scalability; use an indexed/cached aggregate only if profiling justifies it, preserve opt-out visibility semantics.

`LocalCup` in `arena/experience.js` is a bounded state machine (ready, playing, won/draw/lost/champion). `arena/app.js` uses ordinary solo games and fixed per-stage arena/difficulty, consumes result once, keeps replays read-only and keeps favorite configurations untouched. No SQL writes for cup results.

## Etapa 12 — Capa audiovisual orientada a eventos

`Game` conserva callbacks y reglas de simulación. `arena/experience.js` transforma eventos de ronda, impactos, módulos, rachas y resultados en mensajes de Broadcast, con límites de longitud, prioridades y frecuencia. `arena/app.js` consume mensajes con `textContent` y envía versiones breves al Narrator. No genera estado persistente. Los ajustes `captions` y `humor` son preferencias locales, no permisos. El narrador usa `SpeechSynthesisUtterance`; sus callbacks quedan invalidados al cancelar mediante un contador monotónico. `AudioFX.setNarrating` modifica únicamente una ganancia de la música, no los efectos ni la simulación. El score usa tres osciladores y las actualizaciones ya existentes; no añade temporizadores ni peticiones.

`revealScene` usa una animación puntual de 180 ms para vistas de arena; `assets/scenes.css` habilita View Transitions en documentos compatibles. La navegación no se intercepta. Angular `withViewTransitions` se incorpora en fuente para probar en Omarchy; omite transición inicial y respeta reduced motion. No hay migración de datos ni cambio en la API.

## Etapa 13: desacoplamiento del motor (propuesta)

El núcleo de juego debe aislar contratos de render y física, preservando módulos de negocio Java. Ver `ENGINE_DECISION.md`: comparar PlayCanvas/Rapier, PlayCanvas/Ammo y Three.js/Rapier en Omarchy; solo un renderer y un motor físico por build. No implementados ni medidos aquí. Se preservan las vistas y el motor de revisión.


## Entrada, visor y Fundición IX

La portada muestra las acciones de acceso. El Centro de juego contiene los capítulos cuyo encuadre sigue el desplazamiento. El sonido de las puertas y la música original del menú se preparan automáticamente. Si el navegador suspende Web Audio, el primer gesto normal permite reproducirlo. La preferencia de movimiento reducido mantiene las vistas estáticas.

El visor de Arena y Taller mantiene el tamaño de su cuadro CSS y ajusta la cámara a la proporción disponible. La captura de puntero permite arrastrar la órbita. Las flechas cambian el ángulo y la tecla Inicio vuelve al encuadre inicial.

Kestrel y Harrier emiten pulsos en la simulación local. Los pulsos ordinarios siguen el rumbo de salida, los guiados giran con un límite y ambos se extinguen al llegar a un obstáculo o al fin de su duración. Las colisiones actualizan la misma salud y las mismas estadísticas que los contactos de otros chasis. Las reglas de combate online siguen en el servidor.

La terminal de mantenimiento otorga el sello IX. En el capítulo final, el sello abre el contrato de Lucifer. El duelo previo cambia el calor inicial de la primera ronda. La IA de Lucifer persigue y carga siguiendo su propio estado, con un amago en la tercera fase.
