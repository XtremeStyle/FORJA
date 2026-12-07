# FORJA — traspaso corto para continuidad 0.18

**Fecha:** 6-dic-2026. **Checkout:** `FORJA_Entrega_Codex_0.13.0/FORJA_Etapa13`. **Base:** milestone 0.32; consulta [`CODEX_HANDOFF_0.17.md`](CODEX_HANDOFF_0.17.md), `PROMPT_CODEX.md`, `AGENTS.md` y `docs/QUALITY_GATES.md` para alcance y antecedentes.

## Estado que debe preservarse

El titular pidió que esta instancia dejara el videojuego/web ejecutándose para revisión y pasara el resto a otra IA. La revisión está en `http://192.168.1.16:4200/` y el juego en `http://192.168.1.16:4200/arena/index.html`. El servidor Angular ya estaba levantado como sesión de terminal `13065`; no lo cierres. Si la sesión ya no existe, desde `frontend/` ejecuta `npm start -- --host 192.168.1.16`. La API local que acompaña el sitio debe comprobarse por separado antes de afirmar salud de backend.

La rama base incluye Arena con ciclo predecible de sobrecarga (+60% de recarga durante 6 s), anillos en pista, aviso HUD/cabina y coordinación extraída a `match-step.js`; detalles y gates históricos en [`MILESTONE_0.32.md`](MILESTONE_0.32.md). La física Rapier y el renderer Three siguen optativos, renderer heredado es el predeterminado. SwiftShader solo es emulación; no inferir rendimiento de GPU/móvil físicos.

## Diff local en curso: inspecciona y conserva

La IA anterior implementó una primera versión de calor térmico del turbo, documentada en [`MILESTONE_0.33.md`](MILESTONE_0.33.md). **Inspecciona el estado Git y el diff antes de tocarlo; no hagas checkout/reset/rebase que elimine cambios locales.** Archivos principales: `frontend/public/legacy/resource-core.js`, `pilot-simulation.js`, `match-step.js`, `engine.js`; sus contratos `.d.ts`; `frontend/public/arena/index.html`, `app.js`, `arena.css`, `experience.js`; pruebas `frontend/tests/resource-core.test.mjs`; y este traspaso/`CODEX_START_HERE.md`.

Regla actual prevista: acelerar con turbo eleva calor 34 puntos/s; soltarlo enfría 18 puntos/s; a 88% bloquea turbo y no se libera hasta 42%. El HUD muestra una barra por robot incluso con telemetría compacta, aviso de bloqueo y voz/subtítulo opcional al entrar en sobrecalentamiento. Confirma coherencia, límites, casos iniciales de robots sin esos campos, replay/reset de entrenamiento, accesibilidad, layout móvil y estado visual en el juego. Corre la suite; corrige todos los fallos. Unitarias estrictas pasaron 159/159 y `npm run build` pasó con auditoría dist: 71 archivos, 4.649.609 bytes raw/1.617.105 gzip estimados. `npm run engine:bundle` ya dejó Vite runtime actualizado. `test:browser` falló antes de abrir la página porque busca `127.0.0.1:4200`; el servidor está en `192.168.1.16:4200`. Si lo reintentas, establece `FORJA_BROWSER_URL=http://192.168.1.16:4200` y `FORJA_BROWSER_EVIDENCE_DIR=/tmp/forja-browser` para no guardar imágenes en el repo. Comprueba el smoke visual sin generar evidencia nueva, si la herramienta lo permite.

## Prompt para la IA que continúa

> Continúa FORJA en este checkout; lee `docs/CODEX_HANDOFF_0.18.md`, `docs/CODEX_HANDOFF_0.17.md`, `PROMPT_CODEX.md` y `AGENTS.md`. Primero revisa `git status`, el diff completo y sesiones de servidor/pruebas. Conserva el cambio térmico local, termínalo con pruebas y verificación real en `http://192.168.1.16:4200/arena/index.html`; no cierres ese servidor ni declares terminado lo que no verificaste. Luego retoma el roadmap completo, priorizando extracción de `GameCore` con paridad, HUD/accesibilidad/controles móviles, evaluación comparable de renderer/física y mejoras sustanciales del juego y la web. Mantén las funciones existentes, seguridad, privacidad, límites de hosting y gates estrictos; renderer heredado sigue por defecto y Three/Rapier optativos hasta demostrar paridad y rendimiento. No guardes capturas ni videos. Deja cada hito probado, documentado, con commit pequeño y la aplicación local abierta.

La sesión actual no completó el roadmap: la otra IA debe seguir trabajando después de revisar el diff y cerrar este bloque térmico.

## Continuidad posterior — milestone 0.37

El bloque térmico quedó integrado en checkpoints posteriores. El milestone actual extrae la traducción de entrada de teclado/gamepad/puerto externo de `Game` a `frontend/public/legacy/input-core.js` con contrato `.d.ts`, pruebas y publicación explícita del módulo. Ver [`MILESTONE_0.37.md`](MILESTONE_0.37.md). Unitarias estrictas 177/177, build/auditoría `dist` aprobados, auditoría pública aprobada, `npm audit` sin vulnerabilidades y Rapier 1/1 contra `http://192.168.1.16:4200`. Chromium también confirmó el disparador GHOST y su anuncio; la página de arena y `/api/health` respondieron HTTP 200 tras las pruebas. No se guardaron capturas ni videos. El renderer heredado sigue predeterminado; la extracción TS del núcleo completo, campaña, minijuego y mejoras web siguen pendientes.

## Continuidad posterior — milestone 0.38

El propietario de estado `GameCore` ya tiene fuente TypeScript en `frontend/src/app/arena/game-core.ts`; el build verifica tipos estrictos y genera el JS compatible con el runtime estático. Ver [`MILESTONE_0.38.md`](MILESTONE_0.38.md). Unitarias 177/177; harness legacy 9/9; build/auditorías aprobados; Rapier 1/1 en navegador real; módulo servido y API responden 200. No se generaron capturas/videos ni se cerró el servidor. Reglas de dominio y coordinador visual siguen en JS; no se declara terminado el RenderAdapter ni el roadmap de campaña, minijuego y web.

## Continuidad posterior — milestone 0.39

`match-step` ya se migró a `frontend/src/app/arena/match-step.ts`, con eventos tipados para pilotos, pickups, impactos y adaptación de física. Junto a `GameCore`, se genera runtime JS desde TypeScript durante build. Ver [`MILESTONE_0.39.md`](MILESTONE_0.39.md). Unitarias 177/177, harness legacy 9/9, build y auditorías aprobados, Rapier 1/1; Arena, módulos y API responden 200. No se crearon capturas ni videos y no se detuvo el servidor. Movimiento, combate, colisión, recursos y pickups aún tienen reglas JS; continúa extracción incremental y luego campaña, minijuego y mejoras web.

## Continuidad posterior — milestone 0.40

Las reglas de contacto y daño pasaron a `frontend/src/app/arena/combat-core.ts`; el paso de partida consume ese módulo TS y el runtime conserva su JS generado. Ver [`MILESTONE_0.40.md`](MILESTONE_0.40.md). Unitarias 177/177, harness legacy 9/9, build/auditorías aprobados, Rapier 1/1 y dependencias sin vulnerabilidades. Arena, los módulos servidos y API responden 200. El servidor sigue abierto y no se generaron capturas/videos. Resta migrar movimiento, colisión, recursos, pickups y eventos; renderer heredado continúa por defecto.

## Continuidad posterior — milestone 0.41

`resource-core` ya tiene fuente TS en `frontend/src/app/arena/resource-core.ts`. Se conservan tarifas y umbrales térmicos; se cubre piloto legado sin campos térmicos. Ver [`MILESTONE_0.41.md`](MILESTONE_0.41.md). Unitarias 178/178, harness 9/9, build y auditorías aprobados, Rapier 1/1, cero vulnerabilidades. Arena, módulos y API responden 200. El servidor continúa activo y no se generaron capturas/videos. Quedan `pilot-simulation`, movimiento, temporizadores, colisión y pickups en JS.

## Continuidad posterior — milestone 0.42

`pilot-simulation` ya tiene fuente TS y tipos para eventos/puerto físico; consume `resource-core.ts` y es consumido por `match-step.ts`. Ver [`MILESTONE_0.42.md`](MILESTONE_0.42.md). Unitarias 178/178, harness 9/9, build y auditorías aprobados, Rapier 1/1, cero vulnerabilidades. Arena, runtime y API responden 200. Sin capturas/videos y servidor activo. Temporizadores, movimiento y colisión siguen en JS; renderer heredado por defecto.

## Continuidad posterior — milestone 0.43

`motion-core` ya tiene fuente TS en `frontend/src/app/arena/motion-core.ts`; `pilot-simulation.ts` la consume y el build genera el runtime ESM legado. Se conservan aceleración, giro, turbo/nitro, límites, respuesta a obstáculos y autoridad del adaptador físico. Ver [`MILESTONE_0.43.md`](MILESTONE_0.43.md). Unitarias 178/178, harness 9/9, build y auditorías aprobados, Rapier 1/1, cero vulnerabilidades. Arena, API y runtime responden 200. Sin capturas/videos y servidor activo. Temporizadores, colisiones entre robots, pickups y coordinación visual todavía requieren extracción; renderer heredado predeterminado.

## Continuidad posterior — milestone 0.44

`bot-timers` ya tiene fuente TS en `frontend/src/app/arena/bot-timers.ts`, consumida por `pilot-simulation.ts` y generada a runtime ESM para el engine legado. Se mantienen decrementos, cadencia de efectos y recuperación. Ver [`MILESTONE_0.44.md`](MILESTONE_0.44.md). Unitarias 178/178, build y auditorías aprobados, Rapier 1/1 y 0 vulnerabilidades. Arena, módulo y API responden 200; servidor activo, sin capturas/videos. Colisiones entre robots, pickups y distribución visual de eventos son el siguiente límite de dominio/runtime.

## Continuidad posterior — milestone 0.45

`collision-core` y `pickup-core` ya tienen fuentes TS; `match-step.ts` los consume directamente y el build genera sus módulos ESM estáticos. Se conservan corrección de solape/impulso y selección, empate, elegibilidad y efectos de pickups. Ver [`MILESTONE_0.45.md`](MILESTONE_0.45.md). Unitarias 178/178, harness 9/9, build/auditorías aprobados, Rapier 1/1, cero vulnerabilidades. Arena, runtime y API responden 200. Servidor activo; sin capturas/videos. La presentación de eventos, replay, HUD/audio y coordinación visual siguen en JavaScript.

## Continuidad posterior — milestone 0.46

`round-core` y `arena-event` ya tienen fuentes TS. `match-step.ts` consume el cierre de ronda y el pulso de arena; `game-core.ts` consume fases inactivas y cierre de campeonato. Se conserva la puntuación, KO, desempate y ventana de energía. Ver [`MILESTONE_0.46.md`](MILESTONE_0.46.md). Unitarias 178/178, harness 9/9, build/auditorías aprobados, Rapier 1/1 y cero vulnerabilidades. Arena, módulos y API responden 200. Servidor activo; sin capturas/videos. La presentación/replay/HUD/audio y coordinación visual siguen en JS.

## Continuidad posterior — milestone 0.47

Se formalizó el contrato TS `RenderAdapter` y se valida el renderer al iniciar Arena. El mismo engine conserva por ahora la construcción de escena y cámara; el siguiente trabajo puede extraer un frame de presentación tipado y desacoplar comandos de dibujo gradualmente. Ver [`MILESTONE_0.47.md`](MILESTONE_0.47.md). Unitarias 181/181, harness 9/9, build/auditorías aprobados, Rapier 1/1 y smoke heredado/Three 1/1. Cero vulnerabilidades; Arena, módulo y API responden 200. Servidor activo, sin capturas/videos.

## Continuidad posterior — milestone 0.48

`createRenderFrame` ahora entrega poses interpoladas, cámaras/FOV, vibración, pulso de arena y escala de calidad desde TypeScript; `engine.js` consume el frame. Ver [`MILESTONE_0.48.md`](MILESTONE_0.48.md). Unitarias 184/184, harness 9/9, build/auditorías aprobados, Rapier 1/1 y smoke del frame con ambos renderers 1/1. Sin vulnerabilidades; Arena, módulo y API responden 200. Servidor activo y sin capturas/videos. La emisión de geometría y la composición completa siguen en JavaScript.

## Continuidad posterior — milestone 0.49

Arena ahora incluye una campaña local de tres capítulos con dificultad progresiva, rivales y diálogos breves. Derrota o empate reintentan el capítulo actual; victorias avanzan y la final reinicia la historia. No persiste ni entrega XP/clasificación. Se conservó Copa local. Ver [`MILESTONE_0.49.md`](MILESTONE_0.49.md). Unitarias 187/187, build/auditorías aprobados, Rapier 1/1 y smoke de campaña heredado/Three 1/1 cada uno. Arena y API responden 200; servidor PID 332289 activo, sin capturas ni videos.

## Continuidad posterior — milestone 0.50

Academy suma **Relevo de balizas**, un sexto reto con dos objetivos ordenados y ciclo obligatorio; Java y JS comparten validación y Championship/Career actualizan su total. Flyway V10 registra el nuevo ID. Ver [`MILESTONE_0.50.md`](MILESTONE_0.50.md). Suite estricta 190/190, paridad de 306 resultados, Maven/JUnit 31/31, PostgreSQL 17 temporal con V1–V10, HTTP loopback: inteligencia 23/23, Championship 27/27, contrato 35/35; build/auditorías aprobados, cero vulnerabilidades npm. Smoke en navegador real 1/1 y servicio/API 200; servidor PID 332289 sigue abierto. Sin capturas/videos. Continúa el roadmap de mejoras de web, recompensas y extracción gradual del renderer; heredado sigue predeterminado.

## Continuidad posterior — milestone 0.51

Scroll Motion ahora acompaña también el hub Angular con reveals, avance de lectura y limpieza al cambiar de ruta; el modo de movimiento reducido deja todo visible. Ver [`MILESTONE_0.51.md`](MILESTONE_0.51.md). Suite 190/190, navegador Chromium cubrió portada/hub, limpieza, reduced motion y recursos, build/auditorías aprobados, `npm audit` 0. Sin capturas. PID 332289 y API 200. Las vistas estáticas aún requieren integración compartida; el roadmap continúa.
