# FORJA 0.36 — segunda ola de arsenal: HARRIER y BULLDOZER

**Fecha:** 7-dic-2026. **Commit:** `ccc758e feat: add second weapon wave with harrier missile and bulldozer rammer`.

## Cambios

- Se añaden dos mechs más al catálogo (total 8): `harrier` (KIND `missile`, misil guiado) y `bulldozer` (KIND `rammer`, ferro cinético).
- Render procedural extendido con mecanismo de misil.
- Catálogo de workshop ampliado con los dos nuevos chasis.

## Verificación

- Unitarias estrictas: **172/172**, cero fallos, cancelaciones, skips o TODO.
- Build Angular/Vite + auditoría `dist` y `audit:public`: aprobados; `npm audit`: 0 vulnerabilidades.
- Física arena (Rapier runtime): **1/1** (tras regenerar el engine bundle).
- Navegador Chromium/SwiftShader contra servidor real: **6/6** perfiles aprobados.

## Estado

- Arsenal ampliado a ocho modelos/armas ficticias.
- Pendiente: campaña, minijuego de programación, recompensas y web en la siguiente ola.
