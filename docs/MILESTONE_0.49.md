# FORJA 0.49 — campaña arcade local de tres capítulos

**Fecha:** 6-dic-2026. **Alcance:** modo local de Arena; sin migraciones ni cambios de API.

## Cambios

- Se añade una campaña original de tres capítulos en la Fundición 9, con rivales del catálogo, tres arenas y dificultad progresiva. Cada capítulo muestra una introducción breve y un epílogo de victoria.
- La campaña comparte el flujo de combate de Arena, respeta los controles y el chasis elegido, y presenta progreso, capítulo actual y acción siguiente en selección y resultados.
- Empate y derrota reintentan el capítulo actual; la victoria avanza. Tras completar los tres, se puede iniciar de nuevo. El progreso se mantiene en memoria durante la sesión.
- Se conserva la Copa local sin cambios de reglas. La campaña no guarda resultados ni otorga XP, inventario o posición competitiva.
- Contenido ficticio de arcade. El renderer heredado sigue siendo predeterminado y Three sigue siendo optativo.

## Verificación

- `npm run test:unit`: **187/187**, cero fallos, cancelaciones, skips o TODO; incluye pruebas de contenido, secuencia, derrota/reintento y finalización.
- `npm run build`: aprobado; auditoría de `dist` aprobada con 79 archivos, 4.679.390 bytes raw y 1.627.503 gzip estimados. El build informa el aviso previo de chunk Three >500 kB; sigue siendo opcional.
- `npm run audit:public`: aprobado con 90 archivos (463.370 bytes raw, 163.018 gzip estimados). `npm audit --audit-level=low`: cero vulnerabilidades.
- `FORJA_BROWSER_URL=http://192.168.1.16:4200 FORJA_BROWSER_EVIDENCE_DIR=/tmp/forja-browser npm run test:physics`: **1/1**.
- Chromium/SwiftShader contra el servidor activo: smoke de selección e inicio de campaña **1/1 con renderer heredado** y **1/1 con Three**; en ambos, título de capítulo y briefing visibles, sin errores JS ni recursos estáticos fallidos.
- Arena y API Spring/PostgreSQL respondieron HTTP 200. No se generaron capturas ni videos; el servidor PID 332289 quedó activo.

## Pendiente

- Persistencia de campaña entre sesiones, eventos narrativos durante el combate, más capítulos y minijuego de programación siguen abiertos en el roadmap.
- La validación cubre inicio integrado y máquina de progreso; no representa un playtest humano completo de los tres capítulos.
