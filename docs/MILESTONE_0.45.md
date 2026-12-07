# FORJA 0.45 — colisión y pickups en TypeScript

## Cambios

- Se migran `collision-core` y `pickup-core` a `frontend/src/app/arena/`, con contratos tipados para pilotos, normales de impacto, tipos de pickup, elegibilidad y cambios de estado.
- `match-step.ts` consume directamente ambos núcleos TS. La colisión mantiene su corrección de solape, umbral vertical, normal determinista y transferencia de impulso por peso.
- Los pickups mantienen selección del piloto elegible más cercano, desempate justo, restricción de entrenamiento y las reglas actuales de reparación, escudo, carga y nitro.
- Se conserva el cálculo compartido de etapa de daño al reparar. Se estrechó su entrada TS para pedir únicamente HP actual y HP máximo.
- Pruebas de colisión (4) y pickups (3) ejecutan sus fuentes TS; el generador emite los módulos ESM que usa el engine legado. Se retiraron los `.d.ts` duplicados.

## Verificación

- TypeScript estricto y unitarias: **178/178**, cero fallos, cancelaciones, skips o TODO.
- Harness histórico `tests/legacy/powerups.mjs`: **9 escenarios** aprobados.
- Build Angular/Vite y auditoría `dist`: aprobado; 78 archivos, 4.667.705 bytes raw y 1.623.648 gzip estimados.
- Auditoría pública: aprobada; 91 archivos, 456.795 bytes raw y 161.110 gzip estimados.
- `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Rapier en Chromium contra `http://192.168.1.16:4200`: **1/1**, cero fallos, cancelaciones o skips.
- Arena, runtime de colisión/pickups y API `/api/health`: HTTP 200. No se guardaron capturas ni videos; el servidor permanece activo.

## Límites

- Renderizado de eventos, replay, HUD/audio y coordinación general siguen en el engine JavaScript.
- El renderer heredado sigue predeterminado; Three y Rapier continúan optativos. No se ejecutó `test:browser` porque genera capturas.
