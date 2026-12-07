# FORJA — traspaso de continuidad 0.17

**Actualizado:** 6 de diciembre de 2026. **Repositorio:** `FORJA_Etapa13`. **Base acumulativa:** FORJA 0.13.0. **Último checkpoint:** `c09e798 test: cover Rapier R and K recovery controls`. Incluye el HUD 0.17, el banco local de cuatro candidatos de motor, Rapier optativo en la arena, el ajuste del hangar, tres repeticiones por motor/perfil, diez ciclos de preview Workshop, perfil corto de la arena real en GPU local y el ciclo de vuelco/recuperación Rapier probado de punta a punta. Antes de modificarlo, inspeccionar `git status`, no descartar cambios y leer este documento junto con `PROMPT_CODEX.md`, `AGENTS.md`, `CODEX_START_HERE.md`, `docs/CODEX_HANDOFF.md`, `docs/TRANSFER_AUDIT.md`, `docs/ENGINE_DECISION.md`, `docs/ENGINE_EVALUATION.md`, `docs/ARCHITECTURE.md`, `docs/QUALITY_GATES.md`, `docs/AULAS_DE_CIUDAD.md`, `docs/DEPLOY.md`, `docs/HOSTING_RESEARCH.md` y `README.md`. El contexto privado del titular está en `docs/DEVELOPER_CONTEXT.md`: léelo para entender preferencias, pero no lo publiques ni lo muevas al bundle.

## Continuidad de trabajo — 6-dic-2026 (no perder este contexto)

El usuario pidió continuar FORJA, no crear capturas/videos u otros artefactos visuales, y dejar el videojuego disponible para revisión. También indicó que le atraen los menús/estética industrial de Slow Roads y las referencias Slow Roads + Elysian; el estudio previo y las adaptaciones que ya se hicieron están en `docs/REFERENCE_GAMES.md`. La investigación visual ya está incorporada en el hangar; no repitas investigación general en lugar de avanzar código.

**Trabajo versionado en 84cd027, 7eb4c1f, 786626e y c09e798:** vuelco físico optativo de Rapier y ciclo de recuperación probado de punta a punta. `frontend/src/app/arena/rapier-adapter.js` permite rotación de los tres ejes, compone pitch/roll relativos al yaw y copia la orientación a `bot.flip`/`bot.roll` para el renderer. `tip()` aplica impulso angular y `recover()` transforma el impulso de righting desde el marco local al mundo según el yaw del chasis. `frontend/public/legacy/engine.js` conecta ambos con combate y teclas. La ruta cinemática predeterminada no carga el adaptador. Ejecutar `git status --short` antes de seguir.

**Verificación ya observada:** compilación de producción tras corrección de yaw pasó con 59 archivos, 4.615.661 bytes raw y 1.604.502 gzip estimados; el presupuesto 6 MiB/1 MiB por archivo pasó y el banco de motores no se filtra al `dist` Angular. La última `FORJA_BROWSER_URL=http://192.168.1.16:4200 npm run test:physics` pasó **1/1** (63,45 s; cero skips/errores/cancelaciones): prueba de movimiento/rules, vuelco visible, impulso y recuperación a tres yaw (0°, +90°, −90°; >0,2 rad → <0,1 rad y menos del 25% inicial), y duelo local con dos Atlas donde P1 usa `R` y P2 `K`, ambos reciben aviso y salen del estado volcado. Suite unitaria: **103/103**, cero fallos/cancelaciones/omitidas/TODO. `npm run audit:public`: 67 archivos, 415.825 bytes raw / 145.521 gzip estimados, cero fallas. `npm audit --audit-level=moderate`: 0 vulnerabilidades. Todas esas lecturas de runtime fueron Chromium/SwiftShader; no se guardaron imágenes ni videos. Selectores de la arena: `#p1-hud [data-name]`, `#p1-hud [data-condition]`, `#p2-hud [data-condition]`, `#perf`, `#game`. Un sondeo manual anterior con selectores erróneos expiró, no representa fallo del juego.

**Lo próximo, sin perder de vista las metas completas:** (1) perfilar la arena real Three y heredada en GPU local con métricas de draw calls/frame y aislar el coste antes/después, sin guardado de capturas; (2) diseñar y extraer gradualmente el núcleo del juego de renderer/física para el slice actual, con snapshot e interpolación sin duplicar física; (3) continuar el benchmark optimizado/móvil solo cuando haya hardware accesible. El vuelco + recuperación (R y K en duelo) ya está probado en Chromium/SwiftShader; no inferir por eso FPS/memoria móvil ni elevar Three a default. Ejecutar suites HTTP y quality gates backend si hay entorno desechable, sin tocar credenciales reales. Mantener localhost/LAN vivo cuando el entorno lo sostenga. No declarar completo el roadmap y no guardar capturas, videos ni reportes nuevos salvo que el titular cambie la instrucción.

Limitación conocida que la nueva IA debe preservar: el benchmark de render está limitado por vsync en la GPU física (60 FPS), y SwiftShader no predice móviles. Rapier sigue siendo optativo, sobre las reglas arcade existentes; la regresión visual del HUD acredita el estado de vuelco, pero hasta probar orientación/recuperación en física no se debe describir ese comportamiento como cerrado. El estado `flipTimer` y los avisos actuales siguen siendo reglas compartidas con el modo anterior.

**Continuidad 0.18 (6-dic-2026):** el P0 del traspaso quedó verificado en los informes anteriores. Se implementó un slice optativo de Rapier sobre las reglas actuales de Arena: `http://192.168.1.16:4200/arena/index.html?physics=rapier`. El modo original sigue en la URL `/arena/` y no carga el WASM. El build Angular y auditoría `dist` más reciente pasaron con 59 archivos, 4.614.490 bytes raw y 1.604.001 bytes gzip estimados; `audit:public` previo pasó con 67 archivos, 414.138 bytes raw/145.114 bytes gzip estimados. La suite frontend pasó 103/103, la suite de publicación añadida 10/10 y `npm audit` informó cero vulnerabilidades. La integración Playwright más reciente pasó 1/1 en 49,4 s: movimiento con teclado en ambas rutas, carga HTTP 200 del WASM solo en Rapier, daño de combate, contención de los cuerpos dentro del perímetro y diez aperturas/cierres de repetición, además de diez ciclos de salida/reinicio sin excepciones. Ejecutada con Chromium headless/SwiftShader; no valida GPU ni dispositivo móvil. El servidor Angular está activo en `192.168.1.16:4200`; la automatización CUA informó que no hay navegador visible disponible. No se crearon capturas ni videos. Commit base del slice: `7132e34 feat: add opt-in Rapier arena physics slice`; la regresión de daño/perímetro y el ajuste visual del hangar se ampliaron después y quedan en el checkpoint siguiente.

Este documento actualiza el estado operativo y añade prioridades concretas. **No reemplaza ni reduce las metas del Prompt Maestro V3**, que sigue siendo el encargo completo. Varias instrucciones históricas de `CODEX_START_HERE.md`, `TRANSFER_AUDIT.md` y documentos previos dicen que Angular/Spring/Maven/PostgreSQL/PlayCanvas/Three no se han ejecutado. Esas frases quedaron obsoletas por 0.14–0.16: usa los resultados fechados de cada milestone y las evidencias reales más recientes.

## Instrucción directa para la siguiente IA

Continúa desarrollando FORJA en este checkout. No vuelvas a empezar, no repitas una auditoría general como sustituto de trabajo y no termines con una lista de planes. Conserva lo acumulado durante las trece etapas, 0.14–0.17 y el Prompt Maestro V3. Avanza en bloques sustanciales, implementa el siguiente bloque viable, ejecútalo en la aplicación real, corrige lo que falle, deja evidencia y crea commits pequeños y auditables. Trabaja en el orden de prioridad de este traspaso, agrupando tareas dependientes para avanzar con rapidez sin abrir demasiados frentes.

La puerta obligatoria es estricta: **todas las pruebas unitarias deben ejecutarse realmente y quedar en verde**, cero fallos, errores, cancelaciones, omitidas, TODO o suites vacías. No debilites ni borres pruebas. Si una suite agregada recibe una señal externa o se interrumpe, anótala como inconclusa; repítela y obtén el pase completo antes de afirmar que está verde. Una prueba fallida exige diagnóstico, corrección y repetición de la suite afectada y sus regresiones. No declares los gates de producción aprobados solo porque compila o porque hay capturas.

La optimización debe ser medida; la seguridad, accesibilidad y experiencia del jugador también son requisitos. Mantén la intro metálica aprobada, su identidad, el Scroll Motion, el modo invitado, las cuatro cuentas solo-demo, las funciones de arena/taller/academia/carrera/campeonato, el juego local, las repeticiones, el audio, las reglas y las decisiones ya aceptadas. Toda arma, módulo, temperatura y daño son abstracciones ficticias del videojuego: no construir ni describir un robot físico.

## Estado de trabajo 0.17

### 0.16 confirmado en `1a43244`

- Se rediseñó la interacción táctil de la arena: joystick fijo/flotante, modo zurdo, sensibilidad, zona muerta, escala y opacidad configurables/persistidos, control con varios dedos y liberación segura ante pointer-cancel, captura fallida, blur, pestaña oculta y giro de orientación.
- El backend Spring y PostgreSQL se levantaron con Docker Compose. Flyway ejecutó migraciones; `/api/health` identificó `spring-postgresql`. Contrato real de 35 comprobaciones aprobado desde origen local y LAN privado. No hay cuentas demo ni secretos publicados.
- Node aislado por mise quedó en 22.12.0; Angular permanece en 21.2.x. Se fijaron overrides de dependencias transitivas con vulnerabilidades y se regeneró `package-lock.json`. Después de `npm ci`, `npm audit` informó cero vulnerabilidades.
- Maven `clean verify -DfailIfNoTests=true`: 30 JUnit, 0 fallas, 0 errores, 0 omitidas. Angular build/auditor de publicación aprobado. Chromium hizo 6 combinaciones renderer × escritorio/retrato/paisaje y hay capturas desktop/móvil simulado. Todo está documentado en [`MILESTONE_0.16.md`](MILESTONE_0.16.md) y [`evidence/0.16`](evidence/0.16/browser/README.md).
- Se agregó un modo LAN privado: Angular enlazado a la IP privada exacta; Spring y PostgreSQL siguen en loopback. El firewall no se tocó.

### 0.17 en curso (código y pruebas implementados; falta checkpoint)

- El HUD de combate muestra primero integridad, piloto, marcador y reloj. En un viewport estrecho, `Datos` contrae energía, carga y potenciaciones; en desktop amplio se muestra la telemetría. El ajuste automático reacciona al cambio de ancho hasta que el jugador elige manualmente. El botón expone `aria-expanded`/`aria-controls`.
- Un estado contextual basado en datos ya presentes en el motor indica baja, vuelco, daño de blindaje, sistema crítico o mecanismo listo. No se muestran temperatura ni daños por componente como si existieran: ambas mecánicas todavía deben implementarse en las reglas del juego antes de exponerlas en HUD.
- Nuevo módulo comprobable `frontend/public/arena/hud-state.js` y test `frontend/tests/hud-state.test.mjs` verifican prioridad de alertas. Se evita volver a escribir `hidden` y atributos iguales en cada actualización del HUD.
- `frontend/tests/engine/browser-check.mjs` ahora verifica densidad inicial por anchura, autoajuste al cambiar el viewport, control y estado visible/ARIA, además de los casos multitáctiles ya existentes.
- La prueba unitaria frontend más reciente pasó **102/102**, con 0 fallos, 0 cancelaciones, 0 skip y 0 TODO. Build Angular + arena aprobó; auditor del `dist`: 57 archivos, 1,249,343 bytes raw, estimación gzip 377,950 bytes, sin archivos sobre el límite de publicación. `npm audit`: 0 vulnerabilidades.
- Browser Chromium/SwiftShader: **6/6** perfiles aprobaron en la pasada final. Métricas de HUD de esa corrida: renderer WebGL heredado 10 FPS escritorio, 19 retrato, 23 paisaje; Three 7, 12, 14 respectivamente. Esos números son SwiftShader/software y emulación, fluctúan con la carga y **no** son una medición de celular ni cumplen la meta de 60/30 FPS. El perfil 0.16 anterior mostró otros valores, lo que confirma la variabilidad. No inferir rendimiento real de GPU.
- Capturas actuales de arena están en [`evidence/0.17/browser`](evidence/0.17/browser/browser-check.json): `desktop.png`, `mobile-portrait.png`, `mobile-landscape.png` y `mobile-telemetry-expanded.png`. Son capturas auténticas de Chromium, con viewport/táctil emulados, no de móviles físicos.
- Las últimas ediciones 0.17 **aún no están en un commit** al redactar esta nota. Revisar `git status`. Hacer checkpoint después de verificar el diff y documentar el hash resultante en este archivo.

### Ejecución local en esta revisión

- Dirección verificada y abierta en el navegador durante la continuación del 6-dic-2026: `http://192.168.1.16:4200/`; la portada y el proxy `/api/health` respondieron HTTP 200. También se puede abrir desde otro equipo conectado a la misma red privada. La IP puede cambiar; determina la actual con `scripts/run_lan_review.sh` o verifica `ip -4 route get 1.1.1.1`.
- Angular: `192.168.1.16:4200` únicamente. API: `127.0.0.1:8080`. PostgreSQL se publicó solo en `127.0.0.1:5432` y no acepta conexiones de otro equipo; el teléfono accede al backend mediante el proxy Angular en el portátil.
- Health confirmado en este stack: `{"adapter":"spring-postgresql","version":"0.13.0","status":"up"}`. El número 0.13.0 es el valor de compatibilidad de API heredado, no la etiqueta del milestone actual.
- `.local/forja-review.pid` registra el `ng serve` verificado. `scripts/stop_local.sh` revisa PID, comando y cwd antes de enviar TERM y luego para API/DB, preservando el volumen. Los scripts que se ejecutan en una terminal propia se pueden interrumpir con Ctrl+C; luego `scripts/stop_local.sh` detiene API/DB. No matar procesos por patrón ni usar `killall`/`pkill`.
- **Comprueba antes de afirmar que sigue activo**: la sesión de herramienta puede cerrar el servidor; `curl http://<IP-actual>:4200/api/health`, `ss -ltnp` y `docker compose ps`. Para iniciar: `scripts/run_lan_review.sh`. Requiere `.env` local y dependencias ya instaladas; no copiar `.env` a Git ni revelar valores.
- La herramienta CUA integrada no pudo abrir una pestaña visible (el host de automatización de navegador reportó indisponibilidad). Chromium headless/Playwright sí verificó y guardó evidencia; esto no equivale a haber navegado visualmente en la ventana de Chromium del usuario. Si CUA está disponible en la siguiente sesión, úsala; entretanto entrega URL de revisión directa.

### Continuación de motor 0.18 — 6-dic-2026

- Se investigaron Slow Roads y Elysian; los principios aplicados al menú están resumidos en [`REFERENCE_GAMES.md`](REFERENCE_GAMES.md). El hangar ahora da más aire al modelo 3D, reduce el peso visual de bordes/etiquetas y mantiene los controles de FORJA, también en móvil.
- El banco se alineó con el WASM Rapier actual: `@dimforge/rapier3d` 0.21.0 y `vite-plugin-wasm`. Se añadieron diagnósticos stdout para fallos HTTP/red/consola y se corrigió el favicon 404. Se completaron tres repeticiones de 60 s tras 15 s de calentamiento por candidata en perfil Intel HD 4600 y SwiftShader. El resultado no selecciona motor porque vsync limita la GPU y SwiftShader no predice rendimiento en hardware.
- Gates repetidos tras el ajuste del banco: frontend 103/103, Rapier 1/1 en 50,6 s y build Angular/auditor `dist` con 59 archivos, 4.614.490 bytes raw/1.604.001 estimados gzip. Vite advierte sobre `three-core` de 523,29 kB raw, sin fallo del auditor.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades. `npm run audit:public`: 67 archivos, 415.726 bytes raw y 145.499 gzip estimados; sin fallos.
- `npm run test:workshop-lifecycle`: 1/1, 9,75 s; diez entradas/salidas Hub ↔ Workshop, recreación del preview y cero errores inesperados. En modo invitado se reconocen como esperados los 401 de lectura de sesión/diseños.
- `npm run profile:arena:gpu`: Quick Practice real comparó legado y Three en Intel HD 4600 durante 30 muestras tras 15 s de calentamiento; ambas rutas dieron 60 FPS y cero errores. Resultados y límites en `ENGINE_EVALUATION.md`; no se generaron imágenes.

- Se fijaron como dependencias **de desarrollo únicamente** `@babylonjs/core` 9.38.1 (Apache-2.0) y `@babylonjs/havok` 1.3.14 (MIT). La auditoría npm después de instalar informó cero vulnerabilidades.
- `frontend/tests/engine/main.js` ahora contiene escena Babylon + Havok con el mismo paso fijo y secuencia de impulsos. `vite.config.js` excluye Havok de prebundling para servir el WASM del paquete. El runner imprime JSON por stdout; no escribe PNG, video ni reporte a disco. Usa 15 s de calentamiento, 60 s medidos y tres repeticiones por defecto; se puede filtrar `FORJA_BENCH_CANDIDATES` y fijar `FORJA_BENCH_REPETITIONS`.
- Corrida única SwiftShader (no GPU): PlayCanvas/Rapier 13,87 FPS; PlayCanvas/Ammo 13,89; Three/Rapier 24,40; Babylon/Havok 10,01. P95: 100, 100, 66,7 y 100 ms respectivamente. Transferencia JS/WASM sin comprimir: 11,70; 21,74; 6,22 y 12,34 MB. Todos los resultados terminaron sin errores JS/WASM ni error de dispose. Heap, inicialización y método están en `docs/ENGINE_EVALUATION.md`; no extrapolar a hardware físico.
- Se completó una corrida adicional por variante con Chromium visible y la GPU Intel HD Graphics 4600/Mesa, WebGL2 1280×720. Las cuatro variantes alcanzaron el techo de vsync 60 Hz (59,97 FPS, p95 16,8 ms); física 0,216–0,283 ms/paso. La escena sintética queda GPU-bound por el límite de refresco y **no diferencia el rendimiento máximo**. Tres/ Rapier retuvo menor heap y bytes transferidos en este setup, pero requiere repeticiones y ciclo completo del juego antes de considerarse.
- Se ejecutó Quick Practice real en viewport 1280×800: renderer WebGL 53→60 FPS; Three 46 FPS al 90 % de escala adaptativa y luego 60 FPS al 100 %. Doce lecturas por renderer, cero excepciones JS. No son pruebas humanas, térmicas ni móviles.
- El primer ensayo de Havok falló porque Vite devolvió HTML en la ruta del WASM. La exclusión del optimizador resolvió la ruta y el benchmark final cargó física y liberó recursos sin errores. Un primer log de PlayCanvas fue invalidado por cronometraje incorrecto del paso físico; se corrigió y se repitió la serie completa.
- `mise exec -- npm run test:unit`: 102/102, cero fallos, cancelaciones, omitidas y TODO. `mise exec -- npm audit --omit=optional`: cero vulnerabilidades. `mise exec -- npm run build`: Angular y auditor de publicación aprobaron; `dist/forja/browser` mantiene 57 archivos, 1.249.343 bytes raw/377.950 gzip estimados y no incluye Babylon/Havok. Vite conserva su aviso de chunk Three de 523 KB raw.
- No se produjeron ni guardaron capturas o videos nuevos en esta continuación.
- El benchmark es todavía una muestra por candidato y perfil, ambos con una sola repetición. Faltan dos repeticiones, prueba prolongada bajo límite térmico, medición optimizada de red, ciclos de 10 entradas/salidas de Workshop/replay y perfiles físicos en Android/iOS. La arena real ya completó diez ciclos por renderer sin errores, aunque sus lecturas de heap no bastan para evaluar fugas. El profiling breve no equivale a partidas humanas. No cambiar renderer por defecto ni autoridad física hasta pasar esos gates.

### Continuidad de profiling de arena — 6-dic-2026

- `ThreeRenderer` ahora agrupa los meshes opacos por forma/brillo y conserva el tinte en `instanceColor`, reduciendo el conteo de lotes sin alterar triángulos. Una comparación del mismo bundle y arena midió 42→20 draw calls medianos (−52,4%); ambos mantuvieron 60 FPS por límite de refresco y 14.616 triángulos. No inferir una mejora de FPS ni VRAM. Procedimiento y heap JS en `ENGINE_EVALUATION.md`.
- `profile:arena:gpu` acepta `FORJA_PROFILE_RENDERERS=legacy` o `three`, y falla si detecta errores de consola, excepciones o recursos JS/WASM fallidos. La pasada final midió legado 6 llamadas, Three 20; el perfil Three previo al cambio dio 42. Cada corrida fue una muestra de 30 s después de 15 s de calentamiento en Intel HD 4600/Mesa, Chromium visible.
- Comprobación de esta sesión: frontend unitario 103/103; Angular build y auditor `dist` pasaron (59 archivos, 4.618.350 bytes raw, 1.605.422 gzip estimados); perfil A/B real terminó con cero errores. `git diff --check` pasó. Sin capturas ni videos nuevos.
- Revisión local reactivada en `http://192.168.1.16:4200/`; `/api/health` responde `spring-postgresql`. Comprueba la IP de nuevo al reiniciar el equipo. El renderer/física de producción siguen siendo los predeterminados; el slice experimental no se promocionó.

### Continuidad de simulación — milestone 0.19

- `frontend/public/legacy/fixed-step.js` extrae `FixedStepClock` y `interpolatePose`; `engine.js` conserva la simulación a 60 Hz y limita los saltos de tiempo, mientras interpola posición y orientación solo para render. HUD, reglas, replay y estado Rapier siguen leyendo el estado autoritativo.
- Se actualizó la allowlist de assets Angular/auditor para incluir el módulo, y el viewer de replay declara su pose completa. Un primer pase detectó que faltaba el asset y luego que el renderer compartido esperaba snapshots en el viewer; ambos problemas quedaron corregidos antes del pase final.
- Pase final: unitarias **110/110**; `test:physics` **1/1** incluyendo replay y ciclos de vida; build Angular/auditor `dist` pasó con 60 archivos y 4.623.027 bytes raw/1.607.086 gzip estimados; auditoría pública 69 archivos sin fallos. Ver [`MILESTONE_0.19.md`](MILESTONE_0.19.md).
- Esto prepara la extracción progresiva de `game-core`, pero `engine.js` todavía combina reglas, IA y presentación. No hay afirmación de prueba física móvil; la emulación fue Chromium/SwiftShader. Revisión activa: `http://192.168.1.16:4200/`.

### Continuidad de IA — milestone 0.20

- Se extrajo `ArenaAIPolicy` a `frontend/public/legacy/ai-policy.js`. `Game` entrega estado de juego y autoridad de elegibilidad de pickup; la política conserva prioridades, intervalos y acciones de Recluta/Veterano/Élite sin importar render, DOM ni audio. Nuevo contrato TypeScript y allowlist de producción incluidos.
- `mise exec -- npm run test:unit`: **115/115**. `node tests/arena/units.mjs`: **11/11**. `node tests/legacy/powerups.mjs`: nueve comprobaciones de reglas/combate/IA pasaron. Build Angular/Vite, contrato de assets permitidos y auditor `dist` aprobaron (61 archivos, 4.625.064 raw/1.607.907 gzip estimados). `FORJA_BROWSER_URL=http://192.168.1.16:4200 mise exec -- npm run test:physics`: **1/1**, incluidos diez ciclos de replay y arena. Sin material visual guardado.
- Ver [`MILESTONE_0.20.md`](MILESTONE_0.20.md). Aún falta extraer movimiento, combate, pickups y estado de partida a un game-core independiente; la IA sigue siendo solo una política local, no autoritativa online. El frontend/API local continúan disponibles en la IP indicada mientras el servidor esté activo.

### Continuidad de movimiento — milestone 0.21

- `motion-core.js` ahora calcula aceleración, yaw, giro, boost/Nitro, rueda, rebote de perímetro y resolución de obstáculos. `Game.stepBot` coordina energía, audio/FX y delega integración: fallback arcade dentro del módulo o target de velocidad a `PhysicsAdapter.drive` cuando Rapier está activo.
- Contrato TypeScript, allowlist Angular y auditor de assets actualizados. Regresión: unitarias **120/120**, arena **11/11**, simulaciones legacy de power-ups/IA pasaron, build `dist` 62 archivos (4.626.715 raw, 1.608.597 gzip estimados), auditoría public 73 archivos sin fallos, navegador físico **1/1** con Rapier y modo estable.
- Ver [`MILESTONE_0.21.md`](MILESTONE_0.21.md). Siguen pendientes daño/combate/pickups/temporizadores como módulos de dominio, paridad física de cada arena, repeticiones sostenidas, móvil físico y selección de motor. No se generó evidencia visual adicional.

### Reglas de combate — milestone 0.22

- `combat-core.js` ahora resuelve la salida determinista del contacto: mitigación, daño, umbral de blindaje, impacto pesado y vuelco; Game conserva contacto físico y presentación. Ver [`MILESTONE_0.22.md`](MILESTONE_0.22.md).
- Regresión: unitarias **124/124**, arena **11/11**, nueve verificaciones legacy y build/auditoría `dist` aprobadas (63 archivos, 4.627.568 raw, 1.609.091 gzip estimados). `test:physics` completó **1/1** (Chromium/SwiftShader).
- Quedan coordinación de contactos/colisión, pickups, estado, timers y paridad extendida. Sin evidencia visual nueva.

### Reglas de power-ups — milestone 0.23

- `pickup-core.js` comparte elegibilidad entre IA y juego, selecciona colector con desempate justo y calcula cambios de estado sin efectos visuales. Game conserva cooldown, modo, estadísticas y presentación. Ver [`MILESTONE_0.23.md`](MILESTONE_0.23.md).
- Regresión: unitarias **127/127**, arena **11/11**, nueve verificaciones legacy y build/auditorías public/dist aprobados. El dist contiene 64 archivos (4.628.850 raw, 1.609.713 gzip estimados); public, 77 archivos (428.423 raw, 150.852 gzip estimados).
- `test:physics` completó **1/1** en Chromium/SwiftShader con Rapier integrado; queda extraer cooldowns, estado de partida, colisiones y coordinación. Sin evidencia visual nueva.

### Resolución de ronda — milestone 0.24

- `round-core.js` aísla KO, puntos por desempeño, desempate y cierre de campeonato; `Game.update` retiene la transición. Ver [`MILESTONE_0.24.md`](MILESTONE_0.24.md).
- Regresión: unitarias **130/130**, arena **11/11**, nueve verificaciones legacy y build/auditorías public/dist aprobados. `dist`: 65 archivos (4.629.286 raw, 1.610.002 gzip estimados); `public`: 79 archivos (429.219 raw, 151.309 gzip estimados).
- `test:physics` pasó **1/1** en Chromium/SwiftShader. Aún faltan estado y timers completos, colisión, y el núcleo portable que habilite migración del renderer/física.

### Backend y revisión local — 6-dic-2026

- `mise exec -- mvn -f backend/pom.xml clean verify -DfailIfNoTests=true`: **BUILD SUCCESS**, 52 fuentes Java, 8 clases de prueba, **30/30 JUnit**. `python3 scripts/check_junit_reports.py backend/target`: XML frescos aprobados, cero fallos, errores, skips o retries.
- `python3 scripts/check_local.py --output /tmp/forja-local-check-0.24-fixed`: **16/16 suites**. Diez suites HTTP con DBs efímeras `java-jdbc-local` suman **223 checks**, incluido contrato 35/35; también 254 resultados de programas Java/JS, cinco catálogos, unitarias 130/130, arena/replay/cinemática 28/28, quality gate, regresiones y presupuesto público.
- Aparte, se probó `tests/stack_contract.py` contra Spring Boot real + PostgreSQL 17 desechable, con `FORJA_COOKIE_SECURE=false` solo para loopback: Flyway migró la base vacía y pasaron **35/35** (CSRF/origen hostil, JSON inválido y 413, sesiones separadas, owner/aislamiento, XP verificado, cookies/logout/revocación, privacidad). Contenedor y backend temporal se eliminaron. No tocaron la base del servicio existente.
- El runner 16/16 prueba el preview Java/JDBC con HSQLDB; la pasada Spring/PostgreSQL fue separada y desechable. GitHub Actions remoto, concurrencia, proxy, recuperación/rate limiting y seguridad de producción siguen pendientes. Ver el estado P0 actualizado en [`TRANSFER_AUDIT.md`](TRANSFER_AUDIT.md).

### Fases de ronda — milestone 0.25

- `round-core.js` también avanza countdown e intermisión, indicando etiquetas por anunciar, comienzo de combate y vencimiento sin invocar presentación. Ver [`MILESTONE_0.25.md`](MILESTONE_0.25.md).
- Regresión: unitarias **132/132**, arena/replay/cinemática **28/28**, nueve simulaciones legacy; build 65 archivos (4.630.006 raw, 1.610.312 gzip estimados), public 79 archivos (430.035 raw, 151.648 gzip estimados). `test:physics` está en curso.
- Se mantiene en `Game.update` la coordinación de callbacks, audio, reset de ronda y finalización; estados/timers del combate activo y colisión aún no se extrajeron.

### Timers de piloto — milestone 0.26

- `bot-timers.js` concentra expiración de buffs, combo, cooldown, recuperación, pulsos de daño y objetivo de vuelco; Game conserva audio/FX y el port físico. Ver [`MILESTONE_0.26.md`](MILESTONE_0.26.md).
- Unitarias **135/135**, arena/replay/cinemática **28/28**, legacy **9/9**, build 66 archivos (4.630.587 raw, 1.610.654 gzip estimados), public 81 archivos (430.877 raw, 152.140 gzip estimados). `test:physics` pasó **1/1** en Chromium/SwiftShader.
- Energía/carga, acción y combate siguen integrados en `stepBot`; el núcleo completo todavía depende de `Game`.

### Recursos de piloto — milestone 0.27

- `resource-core.js` determina turbo, drain/regeneración, carga, spin por daño, pulsaciones de acción y umbral de flipper. Game conserva audio/estadísticas. Ver [`MILESTONE_0.27.md`](MILESTONE_0.27.md).
- Unitarias **138/138**, arena/replay/cinemática **28/28**, legacy **9/9**; build 67 archivos (4.631.405 raw, 1.611.044 gzip estimados), public 83 archivos (431.969 raw, 152.708 gzip estimados). `test:physics` pasó **1/1** en Chromium/SwiftShader.
- Combate todavía usa la coordinación de `Game`; no atribuir estos módulos a un núcleo portable completo.

### Colisión de chasis — milestone 0.28

- `collision-core.js` controla separación y velocidad normal de dos chasis; Game retiene la respuesta de ataque y feedback. Ver [`MILESTONE_0.28.md`](MILESTONE_0.28.md).
- Unitarias **142/142**, arena/replay/cinemática **28/28**, legacy **9/9**; build 68 archivos (4.631.900 raw, 1.611.312 gzip estimados), public 85 archivos (432.587 raw, 153.089 gzip estimados). `test:physics` pasó **1/1** en Chromium/SwiftShader, con movimiento, recuperación y lifecycle Rapier.
- No extender este resultado a eventos físicos arbitrarios ni a paridad Havok/Ammo/PlayCanvas; siguen optativos.

### Contactos de ataque — milestone 0.29

- `combat-core.js` selecciona por separado los ataques válidos según vida, vuelco, cooldown, carga, botón y arco; Game conserva daño, contacto físico y presentación. Ver [`MILESTONE_0.29.md`](MILESTONE_0.29.md).
- Unitarias **144/144**, arena/replay/cinemática **28/28**, legacy **9/9**; build 68 archivos (4.632.171 raw, 1.611.411 gzip estimados), public 85 archivos (432.993 raw, 153.246 gzip estimados). `test:physics` pasó **1/1** en Chromium/SwiftShader.
- Adaptadores físicos no producen eventos de ataque; sincronía de autoridad y paridad online siguen fuera de alcance.

### Consecuencias de combate — milestone 0.30

- `applyMeleeContact` aplica daño, impulsos, cooldown y combo; efectos y port físico permanecen en Game. Ver [`MILESTONE_0.30.md`](MILESTONE_0.30.md).
- Unitarias **146/146**, arena/replay/cinemática **28/28**, legacy **9/9**; build 68 archivos (4.632.969 raw, 1.611.660 gzip estimados), public 85 archivos (434.095 raw, 153.555 gzip estimados). `test:physics` pasó **1/1** en Chromium/SwiftShader.
- No se afirma aún simulación independiente ni migración del motor.

### Paso fijo de piloto — milestone 0.31

- `pilot-simulation.js` avanza un robot con timers, física arcade/adapter, movimiento y recursos, sin renderer; devuelve eventos para Game. Ver [`MILESTONE_0.31.md`](MILESTONE_0.31.md).
- Unitarias **149/149**, arena/replay/cinemática **28/28**, legacy **9/9**; build 69 archivos (4.634.249 raw, 1.612.218 gzip estimados), public 87 archivos (436.071 raw, 154.465 gzip estimados). `test:physics` pasó **1/1** en Chromium/SwiftShader.
- La orquestación del match, combate entre bots, selección de pickups, replay y finalización aún no se mueve a un `GameCore`.

### Evento jugable de arena — milestone 0.32

- `match-step.js` ahora coordina el paso activo entre pilotos, pickups, contactos y resultado de ronda. Ver [`MILESTONE_0.32.md`](MILESTONE_0.32.md).
- La nueva sobrecarga tiene aviso de 6 s, ventana de 6 s con +60% de recarga y ciclos predecibles; aparece en HUD, anillos 3D y cabina. Landing/hub describen la regla. El entrenamiento no cambia.
- La automatización encontró el rótulo de combate persistente; se fijó su limpieza a 0,8 s. Unitarias **157/157**, legacy **9/9**, Rapier **1/1**, navegador **6/6**, build/auditorías Angular y public aprobadas.
- La prueba de evento usó tiempo de simulación controlado por el bajo frame rate del navegador SwiftShader; no equivale a un playtest humano ni a dispositivos físicos. La migración a `GameCore` completo, físicas elegidas y rendimiento en GPU real sigue pendiente.

## Renderers y benchmark: decisión pendiente

- El producto sigue ejecutando el renderer WebGL heredado por defecto. Three.js es optativo mediante `?renderer=three`; su carga se aplaza. El benchmark de 0.15 usó una arena modesta equivalente, SwiftShader, un pase de 10 s por variante, WebGL2 1280×720. Una pasada informó PlayCanvas+Rapier 12.85 FPS, PlayCanvas+Ammo 13.69, Three+Rapier 22.68; todos con p95 de 100 ms en ese ambiente lento. No concluye calidad/RAM/GPU física.
- En la arena real un benchmark anterior mostró WebGL heredado más rápido que Three, y las corridas 0.16–0.17 siguen mostrando un Three optativo con menos FPS en SwiftShader. Por tanto, **no asciendas Three a renderer por defecto ni Rapier a autoridad física hasta medirlo y pasar paridad**. El runtime jugable aún usa reglas cinemáticas del motor heredado; Rapier no gobierna la partida.
- El Prompt Maestro V3 amplió candidatos: **Babylon.js + Havok**, PlayCanvas + Rapier, PlayCanvas + Ammo, Three + Rapier. Babylon/Havok no se ha instalado en FORJA ni medido. La investigación oficial encontró Babylon Engine 9.38.1 (Apache-2.0 según npm metadata consultada), `@babylonjs/havok` 1.3.14 MIT y API Physics V2; el prototipo de MERIDIAN declaraba Babylon 8.30.0 y no dependía de Havok, sino solo de Babylon y Firebase. No mezclar varios motores en producción.
- Antes de añadir más motores al bundle del producto, ampliar `frontend/tests/engine/` como banco **de desarrollo separado** con Babylon/Havok y medición comparable. Usar una sola escena de referencia, mismo canvas/resolución/DPR, mismos cuerpos/colisiones, iluminación razonablemente equivalente, pasos de física de 60 Hz y la misma secuencia determinista. Medir tres corridas ≥60 s con calentamiento, p50/p95/p99 frame time, FPS, tiempo de física, heap con limitaciones, bytes JS/WASM y gzip de build optimizado, draw calls/triángulos, fallas y liberación de recursos. SwiftShader solo es perfil comparativo de CPU software; añadir GPU local visible y móviles físicos cuando se pueda. Registrar versiones/licencias/CPU/GPU/OS/browser/calidad.
- Actualiza `docs/ENGINE_DECISION.md` y `docs/ENGINE_EVALUATION.md` con protocolo y decisión basada en estos resultados. El renderer elegido no se cambia hasta completar contrato `RenderAdapter`, `PhysicsAdapter`, reglas/IA/inputs/audio/replay/ciclo de vida, pruebas de paridad, experiencia del jugador y resultados medidos. Mantén un solo par renderer/física en producción y la ruta anterior de referencia hasta que la migración pase.

## MERIDIAN: investigación y límites de lo sabido

- La página de GitHub de [MERIDIAN: AFTERFALL](https://github.com/stebanmg133/meridian-afterfall) describe un FPS web con campaña de encuentros, tres mapas procedurales, terreno/vegetación, ciclo de armas y salas de co-op/PvP apoyadas en Firebase Realtime Database. Su README dice que el anfitrión del navegador coordina la partida; el PvP no es autoritativo anti-trampas. Es referencia de escala narrativa, tipos de modos y presentación, no código de FORJA ni referencia de rendimiento objetivo.
- Su `package.json` público ([fuente](https://raw.githubusercontent.com/stebanmg133/meridian-afterfall/main/package.json)) declara Babylon.js 8.30, Firebase 13.4, TypeScript 5.9 y Vite 7.2. Su `src/main.ts` ([fuente](https://raw.githubusercontent.com/stebanmg133/meridian-afterfall/main/src/main.ts)) inicializa sombras PCF 1024, pipeline FXAA/Bloom/Glow, SSAO 8/12 muestras, varios mapas y texturas procedurales de 512×512; las texturas tienen bucles de dibujo Canvas de miles de marcas y mapas de normales calculados por píxel.
- La acumulación de mapas, sombras, SSAO/postprocesado y generación síncrona de texturas **son causas técnicas plausibles** de inicio lento y carga CPU/GPU; es inspección de código, no perfil ni causalidad confirmada. La URL publicada no pudo abrirse con el navegador web disponible y aquí no se reprodujo la prueba subjetiva del titular. Deja eso explícito; no atribuyas sus FPS ni declares la causa demostrada. Sus salas/selección de mapa y narrativa se pueden estudiar conceptualmente. No copies mapas, modelos, nombres, assets ni mecánicas expresivas.
- Babylon.js documenta oficialmente la integración Havok WASM y lo declara MIT ([documentación](https://doc.babylonjs.com/features/featuresDeepDive/physics/havokPlugin/), [paquete](https://www.npmjs.com/package/@babylonjs/havok)). Esa condición legal no implica superioridad técnica; el benchmark y los términos deben verificarse en el momento de uso.

## Prioridades siguientes: avanzar con rapidez y mantener integridad

### P0 — cerrado en esta continuación

1. Revisa todo el diff 0.17, `git diff --check`, dependencia pública permitida y scripts de calidad; confirma que el paquete `dist` no incluye evidencia, `docs/DEVELOPER_CONTEXT.md`, secretos ni archivos del banco de motores.
2. Captura los logs reales de la pasada final 102/102, build/public audit, `npm audit` y browser-check 6/6 en `docs/evidence/0.17/tests/`. No inventes logs retrospectivos: conserva los actuales o vuelve a ejecutar y guarda stdout completo.
3. Resuelto en la continuación del 6-dic-2026: `mise exec -- python3 scripts/check_local.py --output /tmp/forja-check-local-current` terminó **16/16**: `java-sql-parity`, `frontend-unit`, `quality-gate-unit`, `arena-unit`, `legacy-regression`, `public-budget` y las diez suites HTTP, incluido el contrato contra el adaptador preview. El resumen está en `/tmp/forja-check-local-current/summary.json`; esta ruta temporal no es evidencia versionada y el alcance no sustituye Spring/PostgreSQL real. No se generaron capturas ni videos nuevos en esta continuación.
4. **Aprobado el 6-dic-2026:** `mise exec -- mvn -B -f backend/pom.xml clean verify -DfailIfNoTests=true` pasó 30/30; `python3 scripts/check_junit_reports.py backend/target` pasó 30/30 informes frescos; contrato HTTP Spring/PostgreSQL pasó 35/35 con origen loopback y 35/35 con origen LAN privado usando el stack de revisión y cuentas únicas limpiadas. Logs en `docs/evidence/0.17/tests/`. No uses cuentas demo para pruebas/despliegue.
5. Comprueba `curl /api/health`, Angular y conexiones de bind. Actualiza README/handoff con URL e IP actuales. Deja la app disponible si el entorno lo sostiene y explica cómo iniciar/parar.
6. Commit del checkpoint 0.17 con evidencias de esta etapa y estado limpio. Conserva commits previos.

### P1 — motor gráfico y física, migración efectiva

1. Completa dos repeticiones adicionales por variante/perfil con el runner actual. Reduce o desactiva vsync solo con un protocolo que permita comparar sin cambiar de renderer; mantén el resultado limitado a 60 Hz, GPU y SwiftShader como perfiles separados. Añade los diez ciclos de Workshop/replay. Documenta MERIDIAN con hechos/fuentes y limitaciones.
2. Perfila la arena real en GPU local, no solo la escena vacía; identifica si Three pierde rendimiento por draw calls, DPR, materiales, sombras, estructura del escenario, copia canvas o coste de postprocesado. Haz `before/after` reproducible.
3. Diseña `game-core` TS independiente de render, `RenderAdapter`, `PhysicsAdapter`, IA, inputs, audio, UI, networking, persistencia. No corras dos físicas a la vez. Añade fase temporal fija, interpolación, pausa/oculto, dispose y recuperación de contexto.
4. Migra un vertical slice de arena con colisiones 3D estables, gravedad/fricción, movimiento y respuesta, vuelco/recuperación, cámaras, daño/partículas/audio y bots. Sigue el resultado de 0.15 y no quites el renderer anterior hasta aprobar paridad y rendimiento.
5. Crea robots originales diferenciados; investiga Blender/glTF/GLB, LOD, instancing y compresión de geometría/textura. Solo assets licenciados, ligeros y originales.

### P2 — UX de combate y móviles

- El tacto 0.16 ahora es bastante más robusto y el HUD 0.17 se simplifica; faltan pruebas con jugadores y aparatos físicos (iPhone/Android/tableta), zonas seguras reales, latencia, calor físico del móvil, fatiga, mano zurda/diestra, orientación real y suspensión/resume del sistema operativo. La emulación Chromium no equivale a ellas.
- Itera el rediseño industrial/minimalista de landing, login/registro, hub, Workshop, Academy, Career, Championship, inventario/perfil/ajustes/resultados/about; conserva intro y Scroll Motion. Usa capturas reales por sección y evita paneles tipo dashboard, exceso de etiquetas y neón.
- Continúa el HUD por niveles: esenciales, alertas y telemetría. Implementa de forma genuina las mecánicas antes de representarlas: calor/carga/refrigeración, subsistemas con consecuencias legibles, habilidades/cooldowns, opciones accesibles (color, texto, captions), eventos de arena advertidos y balance justo. Añade tests del estado del juego y HUD.
- Mide accesibilidad, teclado, gamepad, controles para tabletas y limpieza de pointer capture/orientación. No declare testeado físicamente hasta contar con dispositivo.

### P3 — taller, balance, progreso y campaña

- Workshop debe evolucionar de selección cosmética/lab de práctica a ensamblaje virtual: slots/conectores abstractos, presupuestos/compatibilidad/propiedad/desbloqueo, guardar/duplicar/probar, personalización. Validación crítica/autorizada por Spring/PostgreSQL; JS no decide ownership, piezas desbloqueadas ni ventaja/rankings. Tests de servidor y paridad.
- Añade estilos virtuales ofensivos/defensivos/ágiles/control/soporte, energía, enfriamiento, daño gradual, mitigación temporal, power-ups de recuperación/escudo/movilidad, arena con eventos anticipados. Equilibra con simulaciones, telemetría de partida y playtest; no regalar dificultad con atributos arbitrarios.
- Revisa IA por arquetipo y situación con máquina de estados/sistema de utilidad y frecuencia de decisión acotada, considerando distancia/energía/calor/daño/power-ups/arena. Añade campaña original industrial con rivales, eventos, jefes, diálogos cortos, humor y tutorial integrado; mantén Academy como aprendizaje de programación abstracta segura (sin código arbitrario ni hardware real).
- Conserva campeón local y reglas de progreso verificadas; no otorgues XP/rango por cliente o partida sin verificación de servidor.

### P4 — seguridad, persistencia y multijugador online

- Spring Boot + PostgreSQL + Flyway se mantienen oficiales; completa login/registro/cierre de sesión, hashing, rotación/expiración, CSRF/cookies, exact-origin, validación, rate limiting viable detrás de proxy, errores, aislamiento, protección anti-inyección SQL; cuenta/password recovery y verificación de correo solo cuando proveedor/cuenta real esté configurado y probado. No finjas que un correo fue enviado.
- Persistir de forma transaccional configuraciones/mods desbloqueados, inventario, progreso de campaña, clasificación opt-in/results; ownership siempre de la sesión. Optimiza SQL con índices/planes, consultas paginadas y sin escrituras por frame.
- Después de autorizar el mismo stack estable, desarrolla duelos online de 2 mediante salas/códigos, Spring WebSocket, readiness, reconexión, sincronización, finalización protegida y resultado persistente. Separar presentación del cliente del servidor autoritativo; no confiar en FPS/score/pickups del cliente. No persistir cada fotograma. Validar latencia/predicción/reconciliación y cuotas; invitado/campaña/duelo local deben sobrevivir a backend inactivo.

### P5 — release académico y hosting

- Completar la matriz de Aulas de Ciudad con archivos/funcionalidad demostrable y confrontar con rúbrica oficial cuando el titular la suministre; ya hay Java/POO/interfaces/JDBC/SQL/Flyway/Spring REST/Angular/TypeScript/Git/JUnit. No inventar autoría ni datos del desarrollador.
- Verificar condiciones vigentes de Netlify/Vercel/GitHub Pages/Render/Neon/Railway con fuentes primarias y presupuesto $0. No crear cuentas, publicar, subir repo ni activar costos sin autorización. Nunca usar keepalive para evadir el sleep de un plan gratis. Preparar despliegue repetible, backups/rollback/quotas y HTTPS.
- Gates antes de producción: CI verde, JUnit/Spring/PostgreSQL real, seguridad, contrato, dist audit, regresiones completas, browsers, físico móvil si se afirma móvil probado, licencias, privacy/terms, recovery/email real, monitoring/cupo. Este checkout continúa siendo revisión local no publicada.

## Comandos de referencia actuales

Desde `frontend/`:

```sh
mise exec -- npm ci
mise exec -- npm run test:unit
mise exec -- npm run build
mise exec -- npm audit
FORJA_BROWSER_URL=http://127.0.0.1:4200 FORJA_BROWSER_EVIDENCE_DIR=../docs/evidence/<milestone>/browser FORJA_BROWSER_REPORT=../docs/evidence/<milestone>/browser/browser-check.json mise exec -- node tests/engine/browser-check.mjs
```

Desde raíz:

```sh
mise exec -- mvn -f backend/pom.xml clean verify -DfailIfNoTests=true
python3 scripts/check_junit_reports.py backend/target
mise exec -- python3 scripts/check_local.py
scripts/run_lan_review.sh
scripts/stop_local.sh
```

Para ejecutar los 35 checks contra Spring/PostgreSQL real usa la orden documentada en `docs/TRANSFER_AUDIT.md` y `docs/MILESTONE_0.16.md`, con origen explícito exacto, `FORJA_COOKIE_SECURE=false` solo local y base desechable (`--disposable`). No ejecutar el contrato contra producción o datos del titular.

## Entrega obligatoria por hito

En el próximo trabajo dejar: commit; descripción de funcionalidades realmente jugables; pruebas completas con contadores y log; capturas del build actual; comparaciones medibles y metodología; licencias; estado implementado/verificado/experimental/pendiente; problemas y correcciones; limitaciones concretas (SwiftShader vs GPU/teléfono); URL local si está activo; siguientes prioridades. No presentes un benchmark de escena vacía como FPS de la arena ni emulación como prueba física.

## Mensaje listo para enviar a la siguiente IA

> Continúa FORJA sobre este repositorio acumulativo y conserva todo lo implementado y aprobado durante las trece etapas y los milestones 0.14–0.17. Lee `docs/CODEX_HANDOFF_0.17.md`, `docs/MILESTONE_0.17.md`, `AGENTS.md`, `PROMPT_CODEX.md`, `CODEX_START_HERE.md` y el Prompt Maestro V3 completo de la conversación. No reconstruyas el proyecto, no repitas la auditoría como sustituto del desarrollo y no entregues solo un plan: avanza de forma sustancial y sostenida. Primero verifica Git/servidores; termina el checkpoint 0.17 y resuelve la ejecución incompleta de `scripts/check_local.py`; todas las suites unitarias deben ejecutarse y pasar sin skips/TODO/cancelaciones. Mantén Angular/TypeScript/Tailwind, Java 21/Spring Boot, PostgreSQL/Flyway, seguridad de sesión/CSRF/ownership, modo invitado, Workshop/Academy/Career/Championship, robots, arena, IA, juego local, controles táctiles/mandos, intro/Scroll Motion/audio, y privacidad. Después compara de forma equivalente Babylon+Havok, PlayCanvas+Rapier/Ammo y Three+Rapier y selecciona con métricas; migra un vertical slice de combate con física desacoplada, sin duplicar motores en producción ni retirar el fallback antes de paridad y rendimiento. Continúa el HUD jerárquico, el rediseño industrial, controles y pruebas físicas, taller modular con validación de servidor, calor/energía/daño/power-ups/eventos de arena, balance/IA/campaña y luego multijugador autoritativo con Spring WebSockets. Mide FPS/frame times/memoria/peso/carga en el mismo equipo y deja claro qué es SwiftShader, emulación o hardware físico. Avanza también la matriz de Aulas de Ciudad y despliegue gratuito sin contratar ni publicar servicios. Por hito entrega código real, tests, capturas, métricas, limitaciones, commit y la app local ejecutándose. No debilites pruebas, no expongas secretos y no declares funciones o pruebas que no se hayan comprobado.
