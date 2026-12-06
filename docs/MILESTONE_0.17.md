# FORJA 0.17 — HUD de combate por niveles

**Estado:** funcionalidad de interfaz implementada; build Angular, suite frontend y prueba Chromium aprobadas. El milestone está pendiente de commit al actualizarse esta nota. No representa el rediseño completo del juego ni la migración definitiva de renderer/física.

## Qué cambió

- El HUD mantiene a la vista piloto, integridad, ronda y tiempo. En anchuras de 600 CSS px o menos, energía, carga y efectos activos empiezan contraídos; `Datos` los muestra u oculta. En ventanas amplias empiezan abiertos. El estado se reajusta al cambiar el ancho/orientación hasta que el jugador cambia manualmente la preferencia durante esa página.
- El control táctil y de teclado anuncia su expansión con `aria-expanded` y `aria-controls`. Los estilos contraídos eliminan la telemetría secundaria, no los valores de vida ni la arena.
- El indicador de condición usa datos reales existentes en `Game`: baja, vuelco, blindaje dañado, sistema crítico y carga del mecanismo suficiente para activar su habilidad. No se introdujeron campos de temperatura ni componentes inventados.
- La escritura del DOM evita reestablecer el mismo estado de alerta en cada tick.

## Pruebas y evidencia

- `mise exec -- npm run test:unit`: **102/102**, sin fallos, errores, cancelaciones, omitidas o TODO. Salida archivada en [`frontend-unit.txt`](evidence/0.17/tests/frontend-unit.txt).
- `mise exec -- npm run build`: Angular y auditoría del árbol de distribución aprobaron. `dist/forja/browser`: 57 archivos, 1,249,343 bytes sin comprimir, gzip estimado 377,950; máximo de archivo 1 MiB, máximo del conjunto 6 MiB. El chunk Three sigue bajo el presupuesto, pero Vite avisa por exceder 500 KiB.
- `mise exec -- npm audit`: cero vulnerabilidades conocidas en la auditoría ejecutada; salida en [`npm-audit.txt`](evidence/0.17/tests/npm-audit.txt). El log completo del build está en [`frontend-build.txt`](evidence/0.17/tests/frontend-build.txt).
- Maven `clean verify -DfailIfNoTests=true` volvió a compilar 52 clases de producción/8 archivos de prueba y pasó **30/30 JUnit**, cero omitidas; el validador de informes frescos pasó 30/30. Contrato HTTP real Spring/PostgreSQL: **35/35** con origen localhost y **35/35** con el origen LAN; salidas en `evidence/0.17/tests/`.
- Browser Chromium/SwiftShader: 6/6 combinaciones pasaron; se comprobó resize escritorio→móvil→escritorio, apertura/cierre con estado accesible, controles multitáctiles, cancelación, orientación, blur y visibilidad.
- La ejecución incompleta anterior de `scripts/check_local.py` quedó resuelta en la continuación del 6-dic-2026: `mise exec -- python3 scripts/check_local.py` pasó **16/16** (seis suites de construcción/unidad/regresión y diez suites HTTP contra servidores y bases desechables). Resumen de esa corrida: `/tmp/forja-check-local-current/summary.json`. Ese agregado prueba el adaptador de revisión loopback; no reemplaza los contratos Spring/PostgreSQL reales ya documentados arriba. En esta continuación no se guardaron capturas ni videos nuevos.
- Capturas: [`desktop.png`](evidence/0.17/browser/desktop.png), [`mobile-portrait.png`](evidence/0.17/browser/mobile-portrait.png), [`mobile-landscape.png`](evidence/0.17/browser/mobile-landscape.png), [`mobile-telemetry-expanded.png`](evidence/0.17/browser/mobile-telemetry-expanded.png). Informe de navegador: [`browser-check.json`](evidence/0.17/browser/browser-check.json).

Las capturas de móvil son emulación Chromium con SwiftShader. No se probó un teléfono físico, una GPU física, memoria de GPU, temperatura ni red móvil. Los FPS observados en software no satisfacen los objetivos 60/30; son una alerta de que aún hay que perfilar y optimizar con hardware real, no una predicción de FPS del usuario.

## Cambios

- `frontend/public/arena/hud-state.js` y `frontend/tests/hud-state.test.mjs` separan y prueban la prioridad de avisos del HUD.
- `frontend/public/arena/index.html`, `app.js` y `arena.css` implementan el control de telemetría y las alertas de condición.
- `frontend/tests/engine/browser-check.mjs` comprueba el comportamiento responsive, estado visible y accesibilidad del control.
- Evidencia y guía de continuación: [`CODEX_HANDOFF_0.17.md`](CODEX_HANDOFF_0.17.md).

## Próximo checkpoint

Cerrar el checkpoint Git de 0.17. Luego ampliar benchmark con Babylon/Havok y avanzar una migración jugable del motor/física guiada por mediciones comparables. La lista íntegra está en [`CODEX_HANDOFF_0.17.md`](CODEX_HANDOFF_0.17.md) y los objetivos originales permanecen en `PROMPT_CODEX.md`.
