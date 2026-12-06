# Criterios de aceptación por etapas

## Etapa 01 — revisión local realizada

- 24 comprobaciones Java de dominio y persistencia SQL (10 reglas/seguridad; 14 operaciones de identidad y sesiones).
- 18 comprobaciones HTTP con solicitudes reales, incluidas las cuatro cuentas demo, CSRF, sesión y límite del cuerpo en el adaptador local.
- 8 pruebas unitarias Node de validación cliente.
- 8 regresiones/simulaciones del juego V5 y 3 comprobaciones visuales de arena invitada.
- 17 comprobaciones de portal en Chromium con un puente a la API real, no navegación HTTP nativa. Capturas escritorio, teléfono simulado, tableta simulada, scroll, registro, login y hub.
- Sin desbordamiento horizontal en las dimensiones probadas; no es una certificación de accesibilidad ni compatibilidad física.

## Pendiente antes de promover Etapa 01 a despliegue

- Resolver dependencias y verificar `npm run build`, `mvn verify`, lockfile, revisión de vulnerabilidades; corregir cualquier error de compilación. La suite JUnit está escrita, no se ejecutó. Añadir tests Spring MockMvc y PostgreSQL real, incluido duplicado concurrente, expiración/revocación y cookies Secure. Validar Flyway sobre base vacía y existente, y recuperación de DB.
- Realizar pruebas directas de navegador, sin puente; validar HTTPS, proxy, cookies, CSRF y headers. Limitar tamaños JSON también en producción (Tomcat tiene límite de formularios, no equivale al límite del adaptador preview); endurecer rate limits ante proxy y ataques distribuidos; revisar abuso de registro y login; configurar recuperación/verificación de email antes de producción abierta. El limitador actual es local a una instancia y puede agrupar usuarios detrás del proxy; no confiar en X-Forwarded-For sin verificar infraestructura. No hay MFA.
- Revisar interfaz con teclado, lector de pantalla, móvil/tableta reales, Chromium/Firefox/Safari; probar conexiones lentas y API en reposo.
- Publicación real y URL compartible. El servicio local no debe exponerse, la base local antigua no se usa en producción.

## Etapa 02 — motor y experiencia multiplataforma

Objetivos de rendimiento (no son mediciones ni garantías): portal sin 3D ni audios pesados en la carga inicial, bundle inicial Angular objetivo <=450 kB antes de gzip (límite de build 800 kB), arena lazy, assets glTF comprimidos y LOD cuando sea viable; límites de partículas y draw calls, DPR adaptable, modo reducido, audio activado por acción del usuario, contexto WebGL detectado y alternativa de práctica ligera si no está disponible. Meta 60 FPS en equipos adecuados, 30 FPS estables en gama baja compatible; medir en dispositivos reales, no únicamente en CPU software. Pruebas del motor Three.js y Rapier: colisiones deterministas dentro de tolerancia, límites del timestep, recuperación de contexto, pausa/pantalla completa, entrada multitáctil, teclado, mandos y accesibilidad. La alternativa CPU 3D heredada existe y se probó; no sustituye la futura migración Three.js/Rapier ni garantiza rendimiento en todos los dispositivos.

## Etapa 03+ — taller, carrera, academia y expansión

Valida propiedad, compatibilidad virtual, requisitos y desbloqueos en el servidor. Evita ejecución de código arbitrario de usuarios: instrucciones limitadas y sandbox para la academia. Las partidas locales son no verificadas y nunca alimentan una clasificación competitiva confiable. Persistencia, misiones, replay, audio narrativo, ranking verificado y hub multijuego se implementarán por separado y con pruebas de negocio.

## Etapa 02 — revisión local realizada

- 11 pruebas unitarias Node nuevas y 8 regresiones del motor.
- 12 comprobaciones nuevas Java/SQL de favoritos; las 24 de autenticación pasaron nuevamente.
- 17 comprobaciones HTTP de favoritos y 18 de autenticación.
- 29 comprobaciones de interfaz Arena Lab 02 (incluye contacto real por teclado, dos punteros táctiles, horizontal/vertical, fullscreen, favoritos vía API) y 17 comprobaciones de portal más un marcador de conclusión.
- 10 comprobaciones HTTP de recursos y enlace al nuevo juego.
- Capturas de renderizado CPU 3D. En una muestra de la prueba de pantalla dividida se observó 30 FPS al límite configurado; no es un benchmark ni prueba de GPU/móvil real.

Pendiente: builds oficiales, PostgreSQL/Flyway real, pruebas de voz audible, mandos físicos, dispositivos reales, hosting público, recuperación de contraseña, Three.js/Rapier, juego en línea y carrera competitiva. No se declara cerrado el gate de producción.

## Etapas 03 y 04 — revisión local acumulativa

- Workshop: 19 comprobaciones Java/SQL y 24 HTTP; 7 pruebas unitarias Node nuevas; 17 comprobaciones de navegador incluyendo perfil público, edición, persistencia y móvil simulado. La transferencia al motor se comprobó en una prueba independiente del navegador (query como fixture) y en una regresión de lógica de juego: pintura de P1, stats intactos. Las capturas reales usan el renderer 3D CPU heredado.
- Academy: 20 comprobaciones Java/SQL y 22 HTTP; 6 pruebas unitarias Node nuevas; 15 comprobaciones de navegador incluyendo colisión, resolución, XP persistente, repetición sin puntos adicionales, segundo nivel, móvil e invitado. Tres mapas resueltos en pruebas de dominio; el navegador resolvió dos. No hay ejecución arbitraria de código. El registro de XP es único por reto; no certifica autoría humana.
- Regresiones: 24 comprobaciones Java de identidad y 12 de favoritos, 21 unitarias frontend en total, 11 de arena y 9 grupos de regresión del juego (incluida pintura), 18 HTTP identidad y 17 HTTP favoritos. Ver logs finales en `evidence/etapa04/`.
- Pendientes antes de producción: las suites Spring/JUnit nuevas están escritas pero no ejecutadas, resolver dependencias, PostgreSQL, hosting, revisión de seguridad, paridad del catálogo Java/JS, accesibilidad y GPU física. No utilizar la base de revisión en producción. La carrera general, inventario, editor virtual de equipamiento, ranking verificado, Blockly, Three/Rapier, online y hub multijuego no están completos. Ver CODEX_HANDOFF.

- Regresiones de navegador del checkpoint 0.4.0: 29 comprobaciones de arena, 3 de transferencia de pintura, 17 de taller y 15 de academia; portal revisado en logs separados.


## Etapa 05: Career & Soundscape — revisión local

- 16 comprobaciones nuevas Java/SQL (incluye carrera en concurrencia, idempotencia, aislamiento y reinicio), 19 HTTP (guest, CSRF, manipulación, sesión), 9 UI (carga, reclamo real, inventario, nivel y móvil). 28 pruebas frontend, 11 de arena y nueve grupos de regresión de power-ups. Ver logs reales en `evidence/etapa05`. Las suites JUnit de producción se incluyen pero aún no han corrido con Maven.
- Audio: 14 efectos renderizados, motor, score y pruebas de mezcla/vida útil. Límite 8 grupos, control de volumen, mute y pausa comprobados offline. Picos/RMS no acreditan calidad perceptual ni ausencia de clipping en todas las combinaciones reales. Pendiente escuchar en dispositivos, voz, latencia, perfiles acústicos y medir rendimiento. WAV de audición fuera del sitio servido. La cinemática no extiende la cuenta regresiva ni aparece al conducir. Revisar log de arena para regresiones e interrupciones.
- No se ha publicado el producto ni se han ejecutado builds Angular/Spring/PostgreSQL, GPU física o pruebas de iOS/Android reales. La optimización y el acabado artístico permanecen en evolución. Siguiente gate: toolchain real, PostgreSQL/Flyway V1–V5, test nativo, migración Three/Rapier, editor y equipamiento virtual, y pruebas de rendimiento y audio en dispositivos representativos.
- Arena final: 33 verificaciones de navegador completadas (exit 0); `arena-browser-interrupted.txt` conserva la ejecución anterior interrumpida por timeout. Capturas finales en `evidence/etapa05/arena/`. El módulo de audio pesa 6.993 bytes sin comprimir (2.617 gzip en medición local); no es una prueba de FPS o latencia.

## Etapa 06

- [x] Dominio Java/SQL: 18 comprobaciones nuevas (bloqueos, categoría, propiedad, persistencia, cambio a configuración predeterminada).
- [x] HTTP: 19 comprobaciones, incluidos CSRF, sesión revocada y campos adicionales rechazados por el adaptador local.
- [x] Frontend: 34 pruebas unitarias acumuladas; 6 de equipamiento.
- [x] Equipo: 10 comprobaciones de navegador con puente HTTP real; previsualización sin escritura, equipar, restaurar y vista móvil.
- [x] Portal: 18 comprobaciones; registro, login, logout, modo invitado, Scroll Motion y ausencia de overflow en móvil.
- [x] Arena: 11 pruebas unitarias y 9 grupos de regresión del motor heredado.
- [ ] Validación Angular/Spring Boot/Flyway en PostgreSQL, GPU física, sonido en dispositivo real y hosting público. El entorno local no demuestra rendimiento final ni certificación audiovisual.
- JUnit `EquipmentTest` listo para el build Maven, pendiente de ejecutar en Omarchy (sin acceso verificado a Maven en este entorno).
- [x] Navegador de Arena: 33 comprobaciones superadas tras ajustar la interfaz, incluyendo presentación cinematográfica, daño, fullscreen, pausa, multijugador y controles táctiles; ver `evidence/etapa06/arena-browser.txt`. Chromium con puente HTTP; renderizador heredado, no GPU física.

## Etapa 07 — revisión local histórica

- Apertura 2,7 s, modo reducido, omisión y repetición: 16 comprobaciones de navegador. 44 unitarias de frontend. 112 comprobaciones Java/SQL acumuladas, 18 HTTP identidad y 25 de portal/autenticación. Consultar logs originales de `evidence/etapa07/`. No se verificó el build oficial ni hosting.

## Etapa 08 — Combat Theatre

- 18 unitarias arena (11 anteriores + 7 repetición/ciclo de vida), 44 frontend, 9 grupos de regresión de juego. `evidence/etapa08/arena-unit-final.txt`, `frontend-unit.txt`, `powerups-regression.txt`.
- 112 comprobaciones Java/SQL (27 identidad + 12 favoritos + 19 taller + 20 academia + 16 carrera + 18 equipamiento). JAR de revisión reconstruido; 18 comprobaciones HTTP de identidad en base temporal. No equivalen a pruebas Spring/PostgreSQL.
- 39 comprobaciones finales del navegador de arena (`arena-browser-final.txt`): repetición 3D desde un impacto producido por teclado, búsqueda sin alterar estado/score, pausa sin rAF, vuelta al juego, multijugador, fullscreen y multitáctil. 14 comprobaciones específicas (`theatre-final.txt`): preview visible/oculto/reducido, resultado real mediante pasos fijos acelerados, estadísticas simétricas, repetición desde resultado, móvil y revancha. No errores de página reportados. Render CPU 3D en entorno de revisión, navegación/HTTP mediante puente; no GPU ni dispositivos físicos.
- `public-budget.json`: 57 archivos estáticos, 349284 bytes brutos, 121778 bytes como suma gzip estimada por archivo; sin fallos. `publish-rejection.json`: la prueba negativa con ZIP sintético fuera del repositorio fue rechazada. La auditoría de dist queda pendiente del build Angular. No confundir bytes de recursos públicos con transferencia inicial o cuota efectiva de hosting. Se conserva evidencia acumulativa fuera de distribución web.
- [ ] Pendientes: npm/Maven y lockfile, Angular/Spring/PostgreSQL reales, Three.js/Rapier, dispositivos físicos, correo, hosting y seguridad de producción, ranking/online y equipamiento avanzado. El replay local no certifica puntuación ni genera XP.

## Etapa 09 — Advanced Engineering

24 nuevas comprobaciones Java/SQL, 23 HTTP, 53 unitarias frontend acumuladas, 16 navegador de laboratorio y 6 de transferencia de configuración a práctica. Ver `evidence/etapa09/`. No hay módulos en duelos normales ni verificación competitiva de resultados locales. Producción pendiente.

## Etapa 10 — Academy Intelligence y apertura refinada

- 21 comprobaciones Java/SQL nuevas (157 acumulativas), 21 HTTP de inteligencia y 22 de Academy original. 16 comprobaciones navegador del simulador: ciclos, sensor, objetivos, repetición, persistencia, invitado y móvil. Registros `java-sql.txt`, `intelligence-http.txt`, `academy-legacy-http.txt`, `intelligence-browser.txt`.
- 70 unitarias frontend (incluye dos pruebas adicionales de la mezcla refinada), 18 arena y 9 grupos del motor. `parity.txt`: cinco catálogos y 254 casos comparados entre JS y Java; no equivale a cobertura exhaustiva. La suite JUnit sigue pendiente de Maven.
- 21 comprobaciones de apertura tras la mezcla final: gesto de audio, mute, skip/Escape, cleanup, foco, replay, preferencias de movimiento, móvil y ausencia de errores. MP4 960x600, H.264/AAC mono, 3,75 s; sonido sintetizado por la misma función real. Sin medición perceptual de realismo. El segundo vídeo sustituye la muestra principal y la primera queda archivada como original.
- Public audit: 59 archivos, 365.943 bytes raw, 128.475 bytes gzip estimado, sin fallos. `intro-budget.json` cuantifica el código de apertura y su memoria PCM, no el bundle Angular. Conservar evidencia fuera de publicación.
- No se repitieron todas las suites de navegador anteriores en esta etapa; no se ha probado el stack de producción, GPU/móvil físico, envío de correo ni hosting. Siguiente gate: Championship y auditoría de producción posterior.


## Etapa 11 — Championship

- 188 comprobaciones Java/SQL acumulativas (157 previas + 31 nuevas); 25 HTTP de Championship; 78 frontend Node; 18 arena Node; 9 grupos de motor; 254 programas y 5 catálogos comparados Java/JS.
- 20 comprobaciones de navegador de Championship con API real, incluidas marcas privadas, opt-in, opt-out, visitante, móvil y persistencia. 13 de la copa local, mediante resultados de ronda controlados y callbacks del motor. 39 de regresión completa Arena. Capturas y logs en `evidence/etapa11/`.
- 385993 bytes sin comprimir y 136571 estimados gzip por recurso del árbol `public`; 64 archivos, auditoría sin fallos. Sin polling ni nuevas dependencias externas. No es medición de carga inicial de Angular ni cuota de proveedor.
- Pendiente: Maven/JUnit, Spring Security real, PostgreSQL/concurrencia real, Angular, migración de 3D, dispositivos físicos, balance humano y hosting. El ranking de programación valida soluciones y no autoría. No hay combate clasificado ni online verificado.

## Etapa 12 — Cinematic Experience

- `cinematic-unit.txt`: 10 pruebas nuevas de eventos, frecuencia, reset, prioridades, humor y ciclo de vida voz/transición. 78 Node frontend y 18 Arena Node, 9 grupos de motor. `auth-http.txt`: 18 comprobaciones de login/registro/sesiones contra Java local. Sin cambios de backend; la suite acumulativa de Java/SQL (188 en etapa 11) no se repitió.
- `cinematic-browser.txt`: 16 comprobaciones, con mock de voz para verificar callbacks y con simulación real para impacto, captura de pantallas de escritorio/móvil y ausencia de errores. `cinematic-browser-initial.txt` conserva fallo de selector exclusivo de escritorio en móvil, corregido en la prueba final. `arena-browser.txt`: 39 comprobaciones de regresión, incluido multitouch, pantalla completa, replay y multijugador.
- `audio-cues.txt` y `audio-metrics.json`: 18 cues distintos renderizados con Web Audio OfflineAudioContext, motor, score, limitación y pan. `score-metrics.json`: RMS normal 0.0138918, duck 0.00416266, restaurado 0.0137495, pausa 0, tres voces. Dos WAV de evidencia. No se verificó voz audible real ni escucha en hardware.
- `public-budget.json`: 393918 bytes raw, 139393 gzip estimado, 65 archivos, sin fallos. No se añaden dependencias externas. `navigation-check.txt`: navegación local nativa bloqueada. Pendiente comprobar View Transitions de documentos/rutas Angular, soporte Safari/iOS, build definitivo, publicación HTTPS y hardware físico. Capturas vía puente al servidor local.

## Etapa 13 — Engineering Release (cierre de revisión local)

- `evidence/etapa13/release-summary.json` resume las pruebas verificadas: 188 Java/SQL acumulativas, paridad de cinco catálogos y 254 programas, 85 unitarias frontend (incluye 7 nuevas del auditor), 28 unitarias arena/cinemática, 9 grupos de regresión del motor, 188 HTTP en nueve suites con bases independientes. La suite combinada fue interrumpida por el límite externo tras las seis primeras suites HTTP; las tres restantes finalizaron separadamente. Los logs originales se conservaron; no existe summary del proceso interrumpido. Las pruebas de navegador se repitieron en ejecuciones independientes: 26 marcadores PASS de portal (incluye marcador de finalización) y 39 arena. Capturas actuales bajo `evidence/etapa13/portal-check/portal/` y `arena-check/arena/`, sin cambios de interfaz en esta etapa.
- `python3 scripts/check_local.py` recompila la revisión local y ejecuta suites de dominio, frontend, motor, publicación y HTTP; `--browser` añade portal/arena con Playwright, `--http-only NAME ...` y `--browser-only portal|arena` permiten repetir suites después de reconstruir. Usa una base temporal distinta por suite; no prueba contra datos del titular. Requiere Java 21, Node, Python y shell; para navegador también Chromium/Playwright. No reemplaza JUnit/Maven ni pruebas de navegador nativo. No se repitieron todas las suites visuales específicas de etapas pasadas.
- Public tree: 65 archivos, 393918 bytes raw, 139393 bytes gzip estimado; siete pruebas negativas/positivas del auditor incluyen evidencia y secretos, enlaces simbólicos, archivos individuales, límite total y raíz vacía. Los límites del build final quedan pendientes, igual que `npm ci`/lockfile. Se conserva el histórico de Etapa 12 dentro del ZIP local, excluido de Git y publicación. No garantiza ausencia de secretos en contenido, revisar manualmente.
- Motor: ADR-013, PlayCanvas+Rapier / PlayCanvas+Ammo / Three.js+Rapier. Sin instalaciones ni mediciones de motores nuevos. No se modificó la apertura aprobada, la lógica de negocio ni la interfaz de juego, excepto el identificador de versión de salud. No se debe presentar este checkpoint como release de producción. Maven y Docker no están instalados en el entorno de cierre.
- Gates de producción abiertos: resolver versiones y lockfiles; compilar Angular/Spring; PostgreSQL real V1–V9 y concurrencia, API JSON limitada, HTTPS/cookies/CSRF/proxy, límites de acceso, recuperación/verificación de correo, quitar vías de identidad local legacy de la distribución pública; revisar dependencias y privacidad; seleccionar motor con benchmark y migrar con regresiones, validar voz/sonido y dispositivos físicos; obtener rúbrica oficial, desplegar en planes gratuitos autorizados y probar URL. Ver `CODEX_START_HERE.md`, `ENGINE_DECISION.md`, `AULAS_DE_CIUDAD.md`, `DEPLOY.md`.


## Auditoría final de traspaso — regla del titular

Todos los casos unitarios deben ejecutarse y pasar; cero fallos, cancelaciones, errores, omitidos o TODO. Si falla una prueba, no avanzar a funcionalidades nuevas hasta corregir y repetir las regresiones correspondientes. No eliminar ni debilitar pruebas para obtener checks. Ver `TRANSFER_AUDIT.md`: 96/96 Node frontend, 28/28 arena/cinemática, 7/7 fixtures Python del gate JUnit, 188 Java/SQL, 188 HTTP, 35 contrato cross-stack local y 254 paridad. Node y el auditor de XML rechazan skips/errores; el CI queda preparado. JUnit/Maven real, Spring/PostgreSQL, Angular y hosting siguen sin verificar. Los logs de esta auditoría están en `evidence/transfer-audit/`. El comando Maven oficial exige informes frescos tras `clean verify`. La última revisión gráfica es la de Etapa 13; sin cambio visual nuevo.
