# Evidencia FORJA 0.15

Capturas PNG generadas en Chromium local, no mockups: partida Three.js en vista escritorio/móvil y Hub después de crear y volver a iniciar sesión con la API PostgreSQL local.

- `browser-check.json`: gate Chromium del frontend servido en `localhost:4200`, ambos renderers y dos tamaños; incluye HUD/performance medidos en Chromium headless SwiftShader. Sus FPS son de software, no predicen rendimiento de GPU física.
- `spring-postgresql-contract.txt`: 35 assertions de contrato contra Spring Boot/PostgreSQL real; no contiene cookies ni contraseñas.
- `junit-summary.txt`: validador de reportes Maven Surefire.
- `local-check/`: reporte integral del preview histórico Java/SQL acumulado, separado del contrato Spring/PostgreSQL actual.
- `engine-candidates/`: resultados JSON e imágenes de los tres prototipos comparables. Transferencia reportada por Vite es tamaño de respuestas JS/WASM sin comprimir.

La cuenta QA de las capturas usa `example.invalid`; no se guardan credenciales de demo. Estos recursos están en `docs/`, excluidos de Angular `dist`; las evidencias históricas completas continúan en el archivo local ignorado `evidence/`.
