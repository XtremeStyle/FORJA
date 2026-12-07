# FORJA 0.34 — arsenal ampliado: cañón y patada cinética

**Fecha:** 7-dic-2026. **Commit:** `771a337 feat: add expanded arena arsenal with cannon and brawler mechs`.

## Cambios

- Se añaden dos modelos de robot al catálogo `frontend/public/legacy/data.js` (índices estables, sin reordenar los cuatro originales):
  - `kestrel` / KESTREL / «Cañón / K-07»: cañón de eje largo, blindaje 140, daño 22.
  - `gavilan` / GAVILÁN / «Patada cinética / G-02»: patada cinética, blindaje 112, daño 16.
- Se extienden las armas con dos nuevos mecanismos de combate (`kind` `cannon` y `kind` `brawler`) en el render procedural `frontend/public/legacy/render3d.js`. Las reglas de combate (`combat-core.js`) siguen siendo genéricas por daño/flipper, por lo que el nuevo contenido hereda la mecánica de blindaje y lanzamiento sin alterar las armas originales.
- El catálogo de workshop (`frontend/public/workshop/catalog.js`) acepta los dos nuevos chasis para enlaces/pinturas de entrenamiento.

## Verificación

- Unitarias estrictas: **167/167**, cero fallos, cancelaciones, skips o TODO (incluye `mech-catalog.test.mjs` y regresiones de combate).
- Build Angular/Vite + auditoría `dist`: aprobado; `audit:public`: aprobado; `npm audit`: 0 vulnerabilidades.
- Física arena (Rapier runtime): **1/1**.
- Navegador Chromium/SwiftShader contra servidor real en `http://192.168.1.16:4200/`: **6/6** perfiles aprobados.
- Contenido nuevo validado como ficticio de arcade: valores dentro de rangos de balance previos.

## Estado

- Renderer heredado sigue como predeterminado; los nuevos mecanismos se renderizan en el mismo pipeline procedural.
- Próximo: extracción del renderizado de mechs a un módulo de presentación si procede, y continuar con campaña/minijuego/web.
