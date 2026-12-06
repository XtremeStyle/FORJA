# ADR-013 — elección del motor gráfico y físico

Estado: propuesta de evaluación; **aún no hay motor nuevo seleccionado para producción**. Comparación repetida el 6 de diciembre de 2026 en SwiftShader y GPU local; los datos y límites están en [`ENGINE_EVALUATION.md`](ENGINE_EVALUATION.md). Sustituye la antigua decisión automática Three.js/Rapier por una evaluación en Omarchy. El renderer heredado continúa siendo la referencia funcional hasta superar las pruebas.

## Candidatos

| Variante | Renderer | Física | Motivo |
|---|---|---|---|
| A (primera candidata) | PlayCanvas Engine | Rapier WASM, integración propia desacoplada | Sistemas de juego y render integrado, física separada y portable |
| B | PlayCanvas Engine | Ammo.js | Menor trabajo de adaptación del motor integrado |
| C | Three.js | Rapier WASM | Alternativa original, control granular del render |
| D | Babylon.js 9.38.1 | Havok 1.3.14 WASM | Renderer/física integrados y flujo Physics V2 |

La pareja D se fijó como dependencia de desarrollo para el banco aislado; ambas licencias fueron revisadas en los metadatos de npm (Apache-2.0 para Core, MIT para Havok). No se importa desde el bundle del juego. La corrida única SwiftShader registrada antes de alinear el runner a Rapier actual (C: 24,40 FPS, D: 10,01 FPS) es histórica y no se mezcla con la matriz repetida que sigue.

La matriz actual ya completó tres repeticiones por candidata y perfil (GPU Intel HD 4600 visible y SwiftShader) con el runner alineado a `@dimforge/rapier3d` 0.21.0. En GPU las cuatro parejas llegaron al límite de 60 Hz y p95 16,8 ms; SwiftShader mantuvo Three + Rapier en torno a 24,39 FPS, PlayCanvas + Rapier 13,94, PlayCanvas + Ammo 13,86 y Babylon + Havok 10,09. Esto mantiene a Three como opción eficiente para seguir perfilando, no como decisión de producción: el perfil GPU está limitado por vsync y el de software no predice rendimiento físico. Aún se requieren carga optimizada, juego real con geometría/assets equivalentes, ciclos completos, validación visual y dispositivos físicos. No cambiar renderer ni autoridad física por esta prueba.

PlayCanvas Engine es MIT, disponible como ES modules con declaraciones TypeScript; no es necesario usar el editor web ni alojar el proyecto allí. El editor es opcional. WebGL 2 es el mínimo común de los candidatos; WebGPU se evalúa solo como mejora opcional. No exigir WebGPU para jugar. La documentación de PlayCanvas contempla Rapier como alternativa a Ammo mediante su capa de backend físico `PhysicsWorld`, pero dicha capa está marcada alfa. No construir el núcleo del juego sobre esa API inestable sin una prueba de integración y justificación.

### Diseño híbrido propuesto

- `game-core` en TypeScript: estados, reglas, controladores de entrada, progresión local, eventos, repetición, IA y contratos; sin dependencia directa de un renderer.
- `PhysicsAdapter`: paso fijo de simulación, snapshots, eventos de contacto y ciclo de vida. En A, Rapier es la única fuente de verdad de poses físicas; actualizar las entidades visuales desde snapshots interpolados. No activar simultáneamente los rigidbodies de Ammo ni duplicar colisiones en PlayCanvas. En B adaptar su sistema nativo de físicas; en C aplicar el mismo contrato con Three.js; en D validar Havok Physics V2 sin mantener una segunda simulación.
- `RenderAdapter`: escena, cámaras, materiales, iluminación, animaciones, partículas, viewport, escalado, recuperación de contexto y `dispose`. No adjudica puntuaciones o progresión. Un solo renderer por build. El portal y login no importan motor ni WASM hasta entrar a Arena/Workshop.
- Los sonidos, captions, power-ups, perfiles, apariencia y controles existentes deben conservarse. Todos los componentes de combate son abstracciones de videojuego; no usar datos de construcción física.
- Rapier documenta determinismo entre plataformas con misma versión, inicialización, orden y operaciones deterministas. No confundirlo con protección antitrampas, ni asumir que toda la lógica de FORJA es determinista; medir hashes y tolerancias con entradas registradas.
- Repeticiones visuales acotadas actuales deben permanecer como fallback; competición en línea requiere un diseño autoritativo separado y validación explícita de viabilidad gratuita.

## Protocolo de benchmark (antes de escoger)

Mantener `frontend/tests/engine/` fuera de `frontend/public`; moverlo a `experiments/engine-bench/` al cerrar el prototipo. Cuatro builds de producción independientes, mismas versiones fijadas en lockfiles, mismos recursos glTF/GLB originales, luces equivalentes, resolución y calidad, dos robots virtuales y arena, cámara, secuencia de inputs y duración. No incorporar los cuatro motores al bundle público. Medir primero WebGL 2, luego WebGPU como dato adicional. Registrar hardware, GPU, navegador, resolución, DPR, versión, temperatura/estado energético y configuración; separar pruebas en navegador real de render software.

1. Medir carga fría y caliente con throttling de red reproducible; transferencia real del portal y lazy chunk de juego por separado, incluidos WASM, modelos y texturas. Registrar bytes gzip/Brotli y tiempos de primer uso.
2. Tres ejecuciones de al menos 60 segundos por variante/perfil, con 15 segundos de calentamiento; registrar medianas y p95/p99 de tiempos de frame, FPS sostenidos, draw calls, CPU/GPU cuando la herramienta los exponga, memoria JS y total cuando sea posible (declarar API ausente), y errores.
3. Evaluar escritorio Omarchy, Android modesto y iOS/iPadOS si se dispone, con modo táctil, pantalla dividida, contexto perdido/restaurado, pausa, pestaña oculta, pantalla completa y cambio de resolución. No simular dispositivos y después afirmar rendimiento físico.
4. Realizar 10 ciclos de entrar/salir de arena, taller y repetición. Verificar que se liberen buffers, observadores, audios y contextos; investigar crecimiento sostenido. Validar paridad de reglas con las pruebas existentes; capturas comparables y evaluación humana de legibilidad y calidad artística.
5. Elaborar tabla con resultados reales, limitaciones, complejidad de mantenimiento, licencias, consumo, aceptación visual y coste de migración. Elegir un único motor para el producto. No elegir A solo porque sea la preferida inicial.

| Gate | A | B | C | D |
|---|---|---|---|---|
| Tres repeticiones / perfil | Completo en GPU y SwiftShader | Completo en GPU y SwiftShader | Completo en GPU y SwiftShader | Completo en GPU y SwiftShader |
| GPU visible / dispositivo físico | Intel HD 4600; móvil sin medir | Intel HD 4600; móvil sin medir | Intel HD 4600; móvil sin medir | Intel HD 4600; móvil sin medir |
| Carga fría/caliente optimizada | Sin medir | Sin medir | Sin medir | Sin medir |
| Dispose al final de la corrida | Sin error | Sin error | Sin error | Sin error |
| Vida útil de 10 ciclos | Sin medir | Sin medir | Sin medir | Sin medir |
| Paridad con reglas de FORJA | Sin ejecutar | Sin ejecutar | Sin ejecutar | Sin ejecutar |
| Calidad visual comparable | Sin evaluar | Sin evaluar | Sin evaluar | Sin evaluar |

El ciclo de vida de diez entradas/salidas ya pasó para el preview Workshop actual y diez salidas/reinicios + diez aperturas/cierres de replay con Rapier optativo. Son pruebas del juego actual y sus adaptadores existentes; no completan los diez ciclos de Arena/Workshop/replay para cada candidato de este banco.

Metas propuestas: portal Angular <=300 KB gzip inicial (medición de red, no suma de todo public); 60 FPS sostenidos en gama media compatible y 30 FPS en perfil bajo compatible; no bucles gráficos permanentes en pausa/oculto; presupuesto de recursos de juego separado y justificado tras benchmark. Si un equipo no soporta WebGL 2, mostrar diagnóstico y ofrecer alternativa ligera/Academy/invitado en lugar de pantalla negra. No prometer compatibilidad con todo dispositivo sin probarlo.

Referencias oficiales consultadas el 05-12-2026:
- https://developer.playcanvas.com/user-manual/engine/
- https://developer.playcanvas.com/user-manual/engine/supported-browsers/
- https://developer.playcanvas.com/user-manual/physics/ammo-alternatives/
- https://www.rapier.rs/docs/user_guides/javascript/determinism/

