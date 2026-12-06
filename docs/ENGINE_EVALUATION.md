# Evaluación inicial del motor — 0.15

## Prototipo comparable

`frontend/tests/engine/` contiene una escena de diagnóstico temporal: estadio básico, dos cuerpos rectangulares dinámicos, piso y 28 parachoques esféricos. Los tres candidatos ejecutan la misma secuencia de impulsos y paso fijo de física a 60 Hz. El visor y el runner son herramientas locales; no forman parte de `frontend/public` ni de Angular `dist`.

Prueba: `cd frontend && mise exec -- npm run engine:bench`. Chromium headless usa WebGL2 SwiftShader por software, viewport 1280×720, 10 s por candidato. `performance.memory` es heap JS del proceso, y `moduleBytes` suma respuestas JS/WASM sin comprimir del servidor Vite. No mide descarga gzip de producción. GPU, teléfonos, temperatura y navegador visible no se han medido.

## Resultado observado (una pasada)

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

Se repitió la partida práctica en Chromium/SwiftShader a viewport de escritorio (1280×800) y móvil emulado (390×844), 7 s por renderer, con la misma arena y controles. En esta escena integrada Three quedó por debajo del WebGL existente: 9 vs. 13 FPS escritorio y 19 vs. 27 FPS móvil emulado; el escalado adaptativo quedó en 60%. No hubo errores JS y ambos iniciaron el combate. Capturas: `docs/evidence/0.15/arena-three-desktop.png` y `arena-three-mobile.png`. Estos números de SwiftShader no predicen GPU real; sí impiden justificar que Three se vuelva predeterminado con la evidencia actual. La ruta Three queda experimental y opt-in.

## Siguientes gates técnicos

1. Instrumentar draw calls y memoria GPU en la partida completa; aislar coste de sombras, tone mapping y resolución.
2. Comparar con GPU visible y teléfono Android/iOS físicos.
3. Probar Rapier como backend intercambiable del movimiento/colisiones, con equivalencia de IA, estadísticas, repeticiones y campeonato.
4. Reducir el bundle de la arena de 163,5 kB gzip con partición/lazy load sin duplicar motores en la distribución.
5. No cambiar el renderer predeterminado ni retirar el anterior hasta aprobar paridad y superar rendimiento en hardware real.
