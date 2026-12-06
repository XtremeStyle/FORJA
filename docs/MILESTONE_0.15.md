# FORJA 0.15 — motor de arena experimental y primera medición

## Implementado

- El punto de partida 0.13.0 permanece intacto en el checkpoint Git `01e71cb`; el arranque oficial del stack se registró en `70caefa`.
- Los prototipos de comparación reproducibles están en `frontend/tests/engine/`: PlayCanvas+Rapier, PlayCanvas+Ammo y Three.js+Rapier. Las dependencias de candidatos se mantienen como devDependencies y no se cargan en Angular.
- La arena conserva las reglas y el renderer previos por defecto. La nueva ruta opcional Three se inicia desde `/arena/index.html?renderer=three`. Reutiliza robots, cámara, HUD, IA, reglas, partículas, controles, estadísticas y repeticiones; renderiza las formas del juego como `InstancedMesh`, con geometría estática precargada y materiales metálicos PBR.
- La compilación Vite genera `frontend/public/arena/runtime/app.js`, importado por la entrada de Arena; Angular no incluye Three en sus chunks iniciales. La entrada base de Arena mide 84.380 B raw / 32.700 B gzip; Three solo se carga dinámicamente cuando se solicita y sus dos chunks suman 528.300 B raw / 131.160 B gzip. El build público auditado tiene 56 archivos, 1.232.554 B raw / 372.415 B gzip estimados. El vendor Three emite la advertencia de chunk >500 kB (523.337 B raw), aunque queda por debajo del límite estricto de 512 KiB por archivo; su split evita enviar ese motor al modo por defecto.
- Se agregaron capturas de navegador reales de la partida en escritorio y viewport móvil emulado, más imágenes y JSON de la comparación, en `docs/evidence/0.15/`.

## Mediciones y decisión

El microbenchmark de una arena sintética en SwiftShader favoreció Three+Rapier, pero la partida integrada completa no: a 1280×800 midió 9 FPS frente a 13 del renderer actual; a 390×844 emulado, 19 frente a 27. El escalado adaptativo llegó al 60%. Ambos abrieron práctica sin errores de JavaScript. Como el renderer anterior gana en esta escena de software y todavía no se han probado GPU real ni teléfono, Three queda experimental y opcional. Rapier aún no controla la física de partida. La evidencia completa y límites están en `ENGINE_EVALUATION.md`.

## Verificación

- `npm run test:unit`: 96/96; cero fallos, cancelaciones, skips o TODO. Durante la primera pasada falló una nueva referencia estática de replay; se corrigió el constructor para reutilizar el tipo de renderer de la partida, se añadió el adaptador a la lista de archivos runtime y se repitió la suite en verde.
- `npm run build`: Angular completo y auditoría de publicación aprobados. Warning existente: stylesheet externo `/assets/scenes.css` no se incluye en el grafo de estilos de Angular.
- `npm run test:browser`: 4/4 flujos Chromium aprobados (renderer existente y Three, escritorio y móvil emulado), con pausa/reanudación, dimensiones no nulas, assets estáticos sin 4xx y cero errores JS. Headless usa SwiftShader; las FPS de esas corridas fluctuaron bajo carga, no se usan como métrica de GPU.
- Registro e inicio de sesión por interfaz Angular probados contra la API real: cuenta de QA persistida, redirección al Hub y `/api/auth/me` devuelve la identidad tras volver a iniciar sesión. Captura: `docs/evidence/0.15/authenticated-hub.png`.
- Contrato final real Spring/PostgreSQL: `35/35` (`tests/stack_contract.py --adapter spring-postgresql --disposable`), incluido CSRF de origen `localhost:4200`, cookies HttpOnly, aislamiento, reglas de XP, Workshop y opt-in de alias. Se usa `http://localhost:4200` como origen local autorizado; el script de arranque ahora anuncia ese host.
- `npm audit`: 11 avisos transitivos (10 moderate, 1 high), concentrados en el toolchain Angular CLI. El cambio compatible no está disponible sin downgrade mayor; no se forzó.
- El stack Spring Boot/PostgreSQL y Flyway sigue arriba y ya pasó el contrato HTTP de 35 comprobaciones en el hito 0.14. El gate integral se repitió tras dividir el bundle: unitarias y HTTP completaron, con un fallo inicial de presupuesto que motivó la carga dinámica. La repetición integral final queda documentada en el informe de evidencia de esta intervención.

## Pendientes sustanciales

La ruta Three todavía usa el modelo de estado y colisiones anteriores: falta adaptar Rapier con un paso físico fijo, estado único y paridad de repetición/campeonato. Faltan modelos GLB originales, efectos de daño integrados en el modelo, pruebas browser formales de los dos renderers, comparación con GPU/teléfono físicos y extracción del bundle de arena. Continúan pendientes el resto de la lista de autenticación/recuperación, despliegue estático gratuito y validación de todos los flujos completos.

## Ejecución local

Ejecutar `./scripts/run_local.sh`, y abrir `http://localhost:4200/arena/index.html?renderer=three` para la variante experimental. La app normal permanece en `http://localhost:4200/`; API en `http://127.0.0.1:8080`. Para parar: Ctrl+C en el proceso Angular y `./scripts/stop_local.sh` para contenedores; los datos de PostgreSQL quedan en el volumen local.
