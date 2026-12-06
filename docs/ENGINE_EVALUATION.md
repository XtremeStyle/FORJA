# Evaluación de motores — 0.15 y mediciones 0.18

## Comparación ampliada: 6 de diciembre de 2026

Se incorporó Babylon.js + Havok al banco aislado de desarrollo (Babylon Core 9.38.1, Apache-2.0; Havok 1.3.14, MIT). El renderer predeterminado y los assets públicos no importan estos paquetes. Vite excluye el módulo Havok de optimización para que su archivo WASM se resuelva desde el paquete local. La tabla de una repetición que sigue es histórica; la matriz repetida y alineada al Rapier actual está más abajo.

El runner ya no guarda PNG, video ni reporte en disco: imprime resultados en stdout. Cada corrida usó Chromium headless con SwiftShader, WebGL2, 1280×720, DPR 1, 15 s de calentamiento y 60 s medidos; una repetición por pareja. La escena de referencia tiene dos cuerpos dinámicos, piso, cuatro paredes y 28 parachoques, entrada determinista e intervalo físico de 1/60 s. La geometría y la iluminación son equivalentes en intención, no una igualación artística exacta. Heap es `performance.memory` de Chromium; transferencia son bytes JS/WASM sin comprimir observados, no bundle gzip de producción. El conteo de draw calls no está expuesto por el adaptador PlayCanvas del prototipo.

| Pareja | FPS | Frame p50 / p95 / p99 | Física ms/paso | Heap JS | JS/WASM transferidos | Inicialización | Draw calls |
|---|---:|---:|---:|---:|---:|---:|---:|
| PlayCanvas + Rapier | 13,87 | 66,7 / 100 / 100 ms | 0,089 | 33,3 MB | 11,70 MB | 3,08 s | no expuesto |
| PlayCanvas + Ammo | 13,89 | 66,7 / 100 / 100 ms | 0,104 | 59,1 MB | 21,74 MB | 1,99 s | no expuesto |
| Three.js + Rapier | 24,40 | 33,4 / 66,7 / 83,4 ms | 0,125 | 17,6 MB | 6,22 MB | 0,40 s | 33 |
| Babylon.js + Havok | 10,01 | 100 / 100 / 100 ms | 0,113 | 40,1 MB | 12,34 MB | 3,55 s | 35 |

Estas corridas iniciales, únicas y consecutivas, son sensibles a carga/temperatura del equipo y renderizadas por software. Las cuatro terminaron sin errores JS, WASM ni errores de liberación. **No bastan por sí solas para escoger renderer ni física**; la matriz repetida está más abajo. No comparar estos bytes con estimaciones gzip ni con corridas históricas del runner de 0.15, cuya instrumentación y duración eran distintas. El primer ensayo de Babylon encontró que Vite servía una página HTML en vez del WASM de Havok; se corrigió excluyendo Havok del optimizer. Ese intento fallido no se incluye como resultado.

La primera medición apuntó a Three + Rapier como pareja prometedora en este perfil limitado. No se promovió a producción: sigue experimental y opcional; el renderer existente sigue por defecto y Rapier/Havok no controlan combates reales.

## Perfil GPU local: 6 de diciembre de 2026

La primera pasada GPU se hizo en Chromium 158 visible/headful con WebGL2 acelerado. `WEBGL_debug_renderer_info` confirmó Intel HD Graphics 4600 (Haswell), ANGLE/Mesa Intel OpenGL ES 3.2; OpenGL del sistema Mesa 26.3.1. Resolución 1280×720, DPR 1, 15 s de calentamiento y 60 s medidos. El equipo usa refresco/vsync de 60 Hz y **las cuatro variantes quedaron limitadas a 59,97 FPS**. Por eso el FPS/p95 no separa su capacidad máxima en esta escena. La matriz actual de tres repeticiones se detalla más abajo.

| Pareja | FPS / p95 / p99 | Física ms/paso | Heap JS | JS/WASM transferidos | Inicialización | Geometría expuesta |
|---|---:|---:|---:|---:|---:|---:|
| PlayCanvas + Rapier | 59,97 / 16,8 / 16,8 ms | 0,216 | 45,0 MB | 11,71 MB | 2,88 s | no expuesta |
| PlayCanvas + Ammo | 59,97 / 16,8 / 16,8 ms | 0,235 | 66,5 MB | 14,55 MB | 1,90 s | no expuesta |
| Three.js + Rapier | 59,97 / 16,8 / 16,8 ms | 0,223 | 19,1 MB | 1,81 MB | 0,49 s | 33 draw calls / 4.764 triángulos |
| Babylon.js + Havok | 59,97 / 16,8 / 16,8 ms | 0,283 | 40,0 MB | 12,35 MB | 3,45 s | 35 draw calls; triángulos no expuestos |

Cada prueba terminó sin errores JS/WASM ni error al disponer. Es **una corrida por variante**, no perfil térmico sostenido; el contador de FPS está sincronizado con 60 Hz y no representa un límite superior sin vsync. No se midieron memoria GPU, temperatura, carga optimizada de red ni dispositivos móviles. El heap, importes y física de este prototipo no sustituyen el profiling de la partida completa.

También se lanzó Quick Practice en la arena real para 12 lecturas de HUD por renderer en Chromium visible, mismo GPU y viewport 1280×800. Legacy/WebGL informó 53 FPS iniciales y después 60 de forma sostenida; Three inició en 46 FPS/90 % de escala y alcanzó 60 FPS/100 %, manteniéndolos durante las lecturas restantes. Cero excepciones de página en ambos. Es una muestra corta con bots y escala adaptativa, no una partida humana ni una prueba de calor/red prolongada. No se guardaron capturas ni videos.

El ciclo de vida se ejercitó 10 veces por renderer de juego: iniciar práctica, dejar simular, pausar y volver al hangar. Hubo cero excepciones de página en legacy y Three. El heap JS osciló 4,4–9,2 MB en legacy y 7,9–14,6 MB en Three durante las 10 muestras; `performance.memory` incluye recolección variable y no mide GPU, así que **no prueba ni descarta fugas**. El ciclo de 10 entradas/salidas del preview Workshop está verificado en la siguiente sección; no se extrapola a los motores candidatos.

## Benchmark comparable repetido con Rapier actual — 6 de diciembre de 2026

Se corrigió `tests/engine/main.js` para importar el mismo paquete `@dimforge/rapier3d` que usa el producto (0.21.0); el runner anterior apuntaba a `@dimforge/rapier3d-compat`, ausente del lockfile vigente. `tests/engine/vite.config.js` usa `vite-plugin-wasm` para esa importación ESM. El runner ahora trae el perfil hardware al frente, informa fallos HTTP/red/consola y agrega diagnóstico legible si una página no termina. Se añadió un favicon de datos a la página de banco para quitar un 404 ajeno a los motores. Todo imprime a stdout; no escribe capturas, videos ni informes.

Cada candidata tuvo tres repeticiones de 15 s de calentamiento y 60 s medidos, en SwiftShader y en la GPU local. Escena constante: dos cuerpos, piso, cuatro paredes y 28 parachoques; 1280×720, DPR 1, WebGL2, 60 Hz. Hardware: Chromium 158 headed, Intel HD Graphics 4600 (Haswell), ANGLE/Mesa 26.3.1. SwiftShader: Chromium 158 headless y WebGL2 por Vulkan. Valores de resumen: mediana de FPS y paso físico; rangos de heap, transferencia bruta y carga inicial muestran variación entre las tres corridas.

| Perfil / pareja | FPS mediano (rango) | p95 de frame | Física mediana (ms/paso) | Heap JS (rango) | JS/WASM observado (rango) | Draw calls / triángulos |
|---|---:|---:|---:|---:|---:|---:|
| GPU · PlayCanvas + Rapier | 59,98 (59,98–59,98) | 16,8 ms | 0,204 | 35,8–61,8 MB | 7,30–12,18 MB | no expuestos |
| GPU · PlayCanvas + Ammo | 59,97 (59,97–59,97) | 16,8 ms | 0,243 | 64,3–69,5 MB | 21,74 MB | no expuestos |
| GPU · Three + Rapier | 59,97 (59,97–59,97) | 16,8 ms | 0,251 | 22,6–23,2 MB | 6,69 MB | 33 / 4.764 |
| GPU · Babylon + Havok | 59,96 (59,62–59,96) | 16,8 ms | 0,385 | 39,9–40,5 MB | 12,34–12,50 MB | 35 / no expuestos |
| SwiftShader · PlayCanvas + Rapier | 13,94 (13,79–13,95) | 100 ms | 0,097 | 34,2–36,3 MB | 12,07–12,18 MB | no expuestos |
| SwiftShader · PlayCanvas + Ammo | 13,86 (13,69–13,89) | 100 ms | 0,114 | 57,3–59,3 MB | 14,55–21,74 MB | no expuestos |
| SwiftShader · Three + Rapier | 24,39 (23,49–24,56) | 66,7–66,8 ms | 0,133 | 21,5–21,9 MB | 6,58–6,69 MB | 33 / 4.764 |
| SwiftShader · Babylon + Havok | 10,09 (10,08–10,11) | 100 ms | 0,115 | 40,0–40,2 MB | 12,35–12,38 MB | 35 / no expuestos |

Las ocho series terminaron sin error de página, HTTP ni `dispose`. En el GPU los FPS quedaron pegados al refresco de 60 Hz; la medición no distingue capacidad máxima ni prueba rendimiento sostenido sin vsync. En SwiftShader Three fue más rápido en esta geometría sintética, pero sigue muy por debajo del objetivo y eso no permite predecir una GPU de jugador. Los tiempos de física, heap y bytes observados no son intercambiables entre APIs; `performance.memory` no mide VRAM y los bytes cambian por caché del navegador/Vite. PlayCanvas no expone draw calls/triángulos en este adaptador. La nueva matriz reemplaza las muestras únicas como referencia comparativa; no sustituye la arena real, la carga fría de build optimizado, pruebas térmicas ni móvil físico. El renderer y la autoridad física actuales no cambian.

## Ciclo de vida del Workshop — 6 de diciembre de 2026

`npm run test:workshop-lifecycle` navega diez veces desde el Hub al Workshop y regresa al Hub en el stack local vivo. En cada entrada espera el preview 3D o su fallback, comprueba los cuatro chasis, cinco espacios de garaje y un solo canvas. El listener `pagehide` libera el preview; el retorno puede restaurarse desde BFCache y `pageshow` vuelve a crear el preview. Chromium usa `prefers-reduced-motion: reduce` para excluir el efecto de transición entre documentos del ensayo. El navegador rechazó las consultas privadas `GET /api/auth/me` y `GET /api/workshop` con 401 esperados en modo invitado; no hubo otros errores JS, HTTP o de consola. Resultado: 1/1 suite estricta, 9,75 s, cero fallos/cancelaciones/skip/TODO. Esto comprueba el preview del Workshop actual, no los diez ciclos de cada motor candidato ni el uso prolongado de memoria/GPU.

## Slice de física Rapier en la arena: 6 de diciembre de 2026

`/arena/index.html?physics=rapier` activa un adaptador experimental para las partidas actuales. Rapier 3D aporta gravedad, cuerpos de chasis, suelo, límites y obstáculos; la actualización fija existente sigue marcando 60 pasos/s. Controles, IA, energía, carga, daño, puntuación, golpes, HUD, cámara, partículas, audio y rondas continúan bajo las reglas actuales de FORJA. Al iniciar una ronda se recolocan los cuerpos y al salir se libera el mundo Rapier. El parámetro no cambia el renderer. La URL sin parámetro conserva la física cinemática y no descarga el WASM.

La compilación carga el adaptador de forma diferida: el JS adicional mide 280 KB raw (49 KB gzip estimados) y el WASM 3,08 MB raw (1,18 MB gzip estimados). La salida temporal de Vite vive en `frontend/build/arena/runtime`; Angular la copia a `/arena/runtime`. La auditoría de publicación conserva su límite agregado y permite únicamente ese WASM Rapier acotado hasta 3,5 MiB dentro de `dist`. La carpeta fuente `public/` conserva su presupuesto original. `vite-plugin-wasm` habilita el import ESM y la licencia de Rapier es Apache-2.0.

Prueba headless/SwiftShader, sin guardar capturas: el humo de navegador inició Rapier, recibió el WASM con HTTP 200, movió el piloto con teclado y no tuvo excepciones; la ruta predeterminada también se movió y no solicitó archivos Rapier. Resultado estricto: 1/1 suite de integración. Ambas variantes rondaron 9 FPS bajo SwiftShader en esa ejecución; no es rendimiento de GPU. La arena con GPU local probada en la sección anterior correspondía a la física cinemática anterior, así que **no** valida todavía el rendimiento, balance, volteo/recuperación, copa ni ciclos de destrucción de Rapier en hardware.

La misma suite verifica el bucle de combate: mantener avanzar+mecanismo causa daño por la ruta de reglas existente, la repetición muestra el impacto y permite volver a pausa, y ninguno de los dos cuerpos traspasa el borde de arena. También completa diez aperturas/cierres de la repetición y diez salidas al hangar con reinicio de Rapier. El renderer y la física se vuelven a inicializar en cada vuelta sin errores de página ni de WASM. Resultado estricto actual: 1/1 suite de integración, 49,4 s bajo SwiftShader. Esto comprueba el flujo de dispose/recreación en Chromium headless; no demuestra ausencia de fugas ni mide memoria/GPU. `npm run test:physics` ejecuta esa prueba contra `FORJA_BROWSER_URL` y no toma ni guarda capturas.

Estado: slice de movimiento, colisión entre chasis y daño de arena utilizable de forma optativa para revisión; no seleccionado para producción. La ruta predeterminada y el fallback siguen intactos. Antes de promoverlo faltan regresiones de vuelco/recuperación y copa, 10 ciclos de vida para Workshop, perfiles de GPU prolongados, dispositivo físico y validación manual de sensación.

La investigación de Slow Roads y Elysian, y los principios de presentación que se aplicaron al hangar, están en [REFERENCE_GAMES.md](REFERENCE_GAMES.md).

## Prototipo comparable

`frontend/tests/engine/` contiene una escena de diagnóstico temporal: estadio básico, dos cuerpos rectangulares dinámicos, piso, cuatro paredes y 28 parachoques esféricos. Las cuatro parejas ejecutan la misma secuencia de impulsos y paso fijo de física a 60 Hz. El visor y el runner son herramientas locales; no forman parte de `frontend/public` ni de Angular `dist`.

Prueba: `cd frontend && mise exec -- npm run engine:bench`. Chromium headless usa WebGL2 SwiftShader por software, viewport 1280×720, 10 s por candidato. `performance.memory` es heap JS del proceso, y `moduleBytes` suma respuestas JS/WASM sin comprimir del servidor Vite. No mide descarga gzip de producción. GPU, teléfonos, temperatura y navegador visible no se han medido.

## Resultado histórico 0.15 (una pasada)

| Pareja | FPS medio | Frame p50 / p95 / p99 | Física por paso | Heap JS | Módulos transferidos | Triángulos / draw calls |
|---|---:|---:|---:|---:|---:|---:|
| PlayCanvas + Rapier | 12,85 | 66,7 / 100 / 100 ms | 0,268 ms | 33,0 MB | 11,66 MB | no expuesto por el prototipo |
| PlayCanvas + Ammo | 13,69 | 66,7 / 100 / 100 ms | 0,485 ms | 70,8 MB | 21,70 MB | no expuesto por el prototipo |
| Three.js + Rapier | 22,68 | 49,9 / 83,3 / 100 ms | 0,310 ms | 16,9 MB | 6,18 MB | 4.764 / 33 |

Evidencia renderizada y datos completos: `evidence/engine-bench/`. La cifra de fotogramas incluye renderizado por software y animación de pestaña headless; no representa una GPU de jugador. La geometría/materiales de PlayCanvas y Three no están artísticamente igualados, por eso FPS, memoria y tamaño no certifican calidad visual ni decisión final.

## Decisión de trabajo

Mantener el renderer WebGL legado y las reglas actuales como ruta predeterminada. Seguir desarrollando el adaptador Three + Rapier como candidata optativa, pues el banco controlado lo muestra eficiente en SwiftShader y con menor heap que las otras parejas en esta escena. El hardware local quedó limitado por vsync y no discrimina la capacidad máxima; estos datos no validan aún la arena completa, calidad visual, carga real, consumo sostenido ni teléfonos. No retirar el fallback ni hacer que Rapier controle todas las partidas hasta medir un build optimizado, completar paridad y probar equipos físicos.

Tres razones de mantenimiento: el renderer Three desacopla objetos, materiales y cámara; Rapier mantiene una interfaz física fija y clara; el adaptador permite preservar las reglas JavaScript existentes mientras se migra el render. El adaptador Three.js ya dibuja la arena de juego completa mediante `?renderer=three`: conserva el estado del motor actual, cámaras, robots, HUD, partículas y entrada. La selección de Three es optativa; sin parámetro sigue el renderer WebGL anterior. El adaptador cachea la geometría fija del estadio en lotes instanciados. La física de partida continúa en las reglas cinemáticas existentes; Rapier sigue siendo candidato, aún no autoridad del combate.

## Compilación y carga diferida

La compilación de producción divide la entrada de Arena y los renderers de carga diferida. En el último build, el runtime de Arena fue 90,05 kB raw/34,55 kB gzip; `three-core` 523,29 kB raw/129,65 kB gzip y el conector Three 4,94 kB/2,06 kB. Al abrir FORJA con el renderer predeterminado no descarga el código Three. El chunk Three raw ronda 512 KiB y Vite advierte que supera 500 kB; el auditor de publicación mantiene el límite individual. Build: `npm run engine:bundle`; `npm run test:browser` valida la variante optativa.

## Comprobación en la arena existente

La partida práctica completa se ejecutó en Chromium/SwiftShader con viewports 1280×800 y 390×844. En una captura manual inicial (7 s por renderer), Three dio 9/19 FPS frente a 13/27 del WebGL existente; en el gate repetible `npm run test:browser` el HUD dio 4/11 frente a 8/20, con escalado adaptativo al 90%. La variación muestra que la animación headless/software no sirve para certificar rendimiento. Ambas rutas abrieron partida, pausa y reanudación sin errores JS ni fallos de assets; el gate guardado está en `docs/evidence/0.15/browser-check.json`. Capturas: `docs/evidence/0.15/arena-three-desktop.png` y `arena-three-mobile.png`. En estas dos corridas Three quedó debajo del renderer existente, por eso sigue experimental y opt-in; falta medir GPU real.

Perfil real actualizado, sin capturas: `npm run profile:arena:gpu` jugó Quick Practice contra IA en Chromium 158 visible, Intel HD Graphics 4600/Mesa 26.3.1, viewport 1280×800, DPR 1, WebGL y Three. Tras 15 s de calentamiento se tomaron 30 muestras de cada renderer durante 30 s; ambos reportaron 60 FPS en min/p10/mediana/p90/máximo, cero errores JS/assets y no requirieron bajar la escala. El canvas midió 1186×439 en legado y 1185×438 en Three. `performance.memory` varió 6,1–13,2 MB y 8,7–17,6 MB, respectivamente; no mide VRAM y no permite concluir ausencia de fugas. Con este monitor limitado a 60 Hz no se observó que Three perdiera FPS frente al renderer anterior en la arena real. Es una prueba corta y una sola pareja de corridas consecutivas, no prueba térmica prolongada, comparación sin vsync ni teléfono físico; tampoco identifica CPU/GPU por componente.

### Lotes opacos Three — perfil comparativo 6-dic-2026

El adapter Three agrupa ahora los objetos opacos por forma y nivel de brillo, y conserva el color individual en `instanceColor`; el material/emisión aplica ese tinte por instancia. Los elementos transparentes mantienen su agrupación anterior por material para preservar orden y alpha. La práctica Quick Practice contra IA se midió en Chromium visible, Intel HD Graphics 4600/Mesa 26.3.1, WebGL, 1280×800, DPR 1, canvas 1185×438. Cada variante tuvo 15 s de calentamiento y 30 muestras de un segundo; el bundle se reconstruyó desde cada versión antes de perfilar.

| Three en la misma arena | FPS min/mediana/p90/máx. | Draw calls mediana/p95 | Triángulos mediana | Heap JS observado |
|---|---:|---:|---:|---:|
| Commit anterior, lotes por material/color | 60/60/60/60 | 42/42 | 14.616 | 8,5–17,3 MiB |
| Lotes opacos por brillo + color de instancia | 60/60/60/60 | 20/20 | 14.616 | 7,5–14,6 MiB |

En esta muestra los draw calls bajaron 52,4% y la geometría enviada no cambió. El monitor quedó limitado a 60 Hz, por lo que no se atribuye una mejora de FPS; el heap es de JavaScript, fluctúa y no mide VRAM. No se guardaron capturas ni reportes. El runner ahora acepta `FORJA_PROFILE_RENDERERS=legacy` o `three` para aislar una ruta y reporta fallos de consola además de excepciones y respuestas de recursos. Esta medición corta no sustituye repeticiones prolongadas, teléfonos físicos ni pruebas de fugas.

## Siguientes gates técnicos

1. Instrumentar draw calls y memoria GPU en la partida completa; aislar coste de sombras, tone mapping y resolución.
2. Comparar con GPU visible y teléfono Android/iOS físicos.
3. Probar Rapier como backend intercambiable del movimiento/colisiones, con equivalencia de IA, estadísticas, repeticiones y campeonato.
4. Reducir el bundle de la arena de 163,5 kB gzip con partición/lazy load sin duplicar motores en la distribución.
5. No cambiar el renderer predeterminado ni retirar el anterior hasta aprobar paridad y superar rendimiento en hardware real.
