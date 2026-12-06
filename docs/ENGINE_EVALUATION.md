# Evaluación de motores — 0.15 y medición 0.18

## Comparación ampliada: 6 de diciembre de 2026

Se incorporó Babylon.js + Havok al banco aislado de desarrollo (Babylon Core 9.38.1, Apache-2.0; Havok 1.3.14, MIT). El renderer predeterminado y los assets públicos no importan estos paquetes. Vite excluye el módulo Havok de optimización para que su archivo WASM se resuelva desde el paquete local.

El runner ya no guarda PNG, video ni reporte en disco: imprime resultados en stdout. Cada corrida usó Chromium headless con SwiftShader, WebGL2, 1280×720, DPR 1, 15 s de calentamiento y 60 s medidos; una repetición por pareja. La escena de referencia tiene dos cuerpos dinámicos, piso, cuatro paredes y 28 parachoques, entrada determinista e intervalo físico de 1/60 s. La geometría y la iluminación son equivalentes en intención, no una igualación artística exacta. Heap es `performance.memory` de Chromium; transferencia son bytes JS/WASM sin comprimir observados, no bundle gzip de producción. El conteo de draw calls no está expuesto por el adaptador PlayCanvas del prototipo.

| Pareja | FPS | Frame p50 / p95 / p99 | Física ms/paso | Heap JS | JS/WASM transferidos | Inicialización | Draw calls |
|---|---:|---:|---:|---:|---:|---:|---:|
| PlayCanvas + Rapier | 13,87 | 66,7 / 100 / 100 ms | 0,089 | 33,3 MB | 11,70 MB | 3,08 s | no expuesto |
| PlayCanvas + Ammo | 13,89 | 66,7 / 100 / 100 ms | 0,104 | 59,1 MB | 21,74 MB | 1,99 s | no expuesto |
| Three.js + Rapier | 24,40 | 33,4 / 66,7 / 83,4 ms | 0,125 | 17,6 MB | 6,22 MB | 0,40 s | 33 |
| Babylon.js + Havok | 10,01 | 100 / 100 / 100 ms | 0,113 | 40,1 MB | 12,34 MB | 3,55 s | 35 |

Son corridas únicas, consecutivas, sensibles a carga/temperatura del equipo y renderizadas por software. Las cuatro terminaron sin errores JS, WASM ni errores de liberación. **No bastan para escoger renderer ni física**: faltan dos repeticiones, GPU visible, carga fría medida por red, calidad visual revisada, salida optimizada de producción y teléfono físico. No comparar estos bytes con estimaciones gzip ni con corridas históricas del runner de 0.15, cuya instrumentación y duración eran distintas. El primer ensayo de Babylon encontró que Vite servía una página HTML en vez del WASM de Havok; se corrigió excluyendo Havok del optimizer. Ese intento fallido no se incluye como resultado.

La medición mantiene Three + Rapier como la mejor pareja en este perfil limitado. No se promovió a producción: sigue experimental y opcional; el renderer existente sigue por defecto y Rapier/Havok no controlan combates reales.

## Perfil GPU local: 6 de diciembre de 2026

Se repitió una corrida por candidato en Chromium 158 visible/headful con WebGL2 acelerado. `WEBGL_debug_renderer_info` confirmó Intel HD Graphics 4600 (Haswell), ANGLE/Mesa Intel OpenGL ES 3.2; OpenGL del sistema Mesa 26.3.1. Resolución 1280×720, DPR 1, 15 s de calentamiento y 60 s medidos. El equipo usa refresco/vsync de 60 Hz y **las cuatro variantes quedaron limitadas a 59,97 FPS**. Por eso el FPS/p95 no separa su capacidad máxima en esta escena.

| Pareja | FPS / p95 / p99 | Física ms/paso | Heap JS | JS/WASM transferidos | Inicialización | Geometría expuesta |
|---|---:|---:|---:|---:|---:|---:|
| PlayCanvas + Rapier | 59,97 / 16,8 / 16,8 ms | 0,216 | 45,0 MB | 11,71 MB | 2,88 s | no expuesta |
| PlayCanvas + Ammo | 59,97 / 16,8 / 16,8 ms | 0,235 | 66,5 MB | 14,55 MB | 1,90 s | no expuesta |
| Three.js + Rapier | 59,97 / 16,8 / 16,8 ms | 0,223 | 19,1 MB | 1,81 MB | 0,49 s | 33 draw calls / 4.764 triángulos |
| Babylon.js + Havok | 59,97 / 16,8 / 16,8 ms | 0,283 | 40,0 MB | 12,35 MB | 3,45 s | 35 draw calls; triángulos no expuestos |

Cada prueba terminó sin errores JS/WASM ni error al disponer. Es **una corrida por variante**, no perfil térmico sostenido; el contador de FPS está sincronizado con 60 Hz y no representa un límite superior sin vsync. No se midieron memoria GPU, temperatura, carga optimizada de red ni dispositivos móviles. El heap, importes y física de este prototipo no sustituyen el profiling de la partida completa.

También se lanzó Quick Practice en la arena real para 12 lecturas de HUD por renderer en Chromium visible, mismo GPU y viewport 1280×800. Legacy/WebGL informó 53 FPS iniciales y después 60 de forma sostenida; Three inició en 46 FPS/90 % de escala y alcanzó 60 FPS/100 %, manteniéndolos durante las lecturas restantes. Cero excepciones de página en ambos. Es una muestra corta con bots y escala adaptativa, no una partida humana ni una prueba de calor/red prolongada. No se guardaron capturas ni videos.

El ciclo de vida se ejercitó 10 veces por renderer de juego: iniciar práctica, dejar simular, pausar y volver al hangar. Hubo cero excepciones de página en legacy y Three. El heap JS osciló 4,4–9,2 MB en legacy y 7,9–14,6 MB en Three durante las 10 muestras; `performance.memory` incluye recolección variable y no mide GPU, así que **no prueba ni descarta fugas**. Falta repetir 10 ciclos para Workshop y repetición y revisar memoria con herramientas nativas.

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

Priorizar **Three.js + Rapier** para el primer adaptador de Arena. En esta prueba obtuvo 1,77× el FPS de PlayCanvas+Rapier y aproximadamente la mitad de heap y transferencia del prototipo PlayCanvas+Ammo. Rapier consumió tiempos muy próximos en Three y PlayCanvas; Ammo no obtuvo una ventaja de rendimiento que compensara su peso en este escenario. Esta es una selección para avanzar, no una validación de producción: debe repetirse con build optimizado y hardware/GPU visibles antes de retirar el renderer existente.

Tres razones de mantenimiento: el renderer Three desacopla objetos, materiales y cámara; Rapier mantiene una interfaz física fija y clara; el adaptador permite preservar las reglas JavaScript existentes mientras se migra el render. El adaptador Three.js ya dibuja la arena de juego completa mediante `?renderer=three`: conserva el estado del motor actual, cámaras, robots, HUD, partículas y entrada. La selección de Three es optativa; sin parámetro sigue el renderer WebGL anterior. El adaptador cachea la geometría fija del estadio en lotes instanciados. La física de partida continúa en las reglas cinemáticas existentes; Rapier sigue siendo candidato, aún no autoridad del combate.

## Compilación y carga diferida

La compilación de producción divide la entrada Arena (84,4 kB / 32,7 kB gzip) y el renderer Three en dos chunks de carga diferida (528,3 kB / 131,2 kB gzip juntos). Al abrir FORJA con el renderer predeterminado no descarga el código Three. El chunk Three bruto ronda el límite de 512 KiB y provoca un warning de Vite >500 kB, pero mantiene el presupuesto público estricto por archivo. Build: `npm run engine:bundle`; la suite `npm run test:browser` valida que ambos chunks carguen sin errores en la variante optativa.

## Comprobación en la arena existente

La partida práctica completa se ejecutó en Chromium/SwiftShader con viewports 1280×800 y 390×844. En una captura manual inicial (7 s por renderer), Three dio 9/19 FPS frente a 13/27 del WebGL existente; en el gate repetible `npm run test:browser` el HUD dio 4/11 frente a 8/20, con escalado adaptativo al 90%. La variación muestra que la animación headless/software no sirve para certificar rendimiento. Ambas rutas abrieron partida, pausa y reanudación sin errores JS ni fallos de assets; el gate guardado está en `docs/evidence/0.15/browser-check.json`. Capturas: `docs/evidence/0.15/arena-three-desktop.png` y `arena-three-mobile.png`. En estas dos corridas Three quedó debajo del renderer existente, por eso sigue experimental y opt-in; falta medir GPU real.

## Siguientes gates técnicos

1. Instrumentar draw calls y memoria GPU en la partida completa; aislar coste de sombras, tone mapping y resolución.
2. Comparar con GPU visible y teléfono Android/iOS físicos.
3. Probar Rapier como backend intercambiable del movimiento/colisiones, con equivalencia de IA, estadísticas, repeticiones y campeonato.
4. Reducir el bundle de la arena de 163,5 kB gzip con partición/lazy load sin duplicar motores en la distribución.
5. No cambiar el renderer predeterminado ni retirar el anterior hasta aprobar paridad y superar rendimiento en hardware real.
