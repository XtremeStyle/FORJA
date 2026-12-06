# FORJA 0.24 — reglas de resultado de ronda

**Estado:** puntuación de ronda, ganador de campeonato y condición de cierre están desacoplados del ciclo principal.

## Cambios

- `round-core.js` aplica la prioridad KO, cálculo ponderado por daño/impactos/control, límites de puntuación, umbral de empate, condición de campeonato y ganador final.
- `Game.update` conserva transiciones de fase, estadísticas y callbacks, delegando el resultado a funciones puras.
- El contrato TypeScript, la entrada permitida en la distribución y el staging Angular incluyen el nuevo módulo.
- Tres pruebas cubren KO, comparación y límites por categoría, desempate y cierre por victorias/ronda máxima.

## Verificación

- Unitarias: **130/130**; arena: **11/11**; nueve verificaciones legacy de power-ups, combate e IA pasaron.
- Build y auditoría `dist`: aprobados; 65 archivos, 4.629.286 bytes raw y 1.610.002 gzip estimados.
- Auditoría `public`: 79 archivos, 429.219 bytes raw y 151.309 gzip estimados, cero fallos.
- `test:physics` pasó **1/1** en Chromium/SwiftShader, con Rapier optativo y ciclos de arena. Maven/JUnit real: **30/30**; runner `check_local.py`: **16/16 suites**, 223 checks HTTP contra el preview Java/JDBC local. Además, Spring/PostgreSQL 17 desechable pasó Flyway y el contrato HTTP **35/35**.

`engine.js` sigue siendo el coordinador de fase y estado. Persisten la extracción del estado completo de ronda, countdown/timers, colisiones y un núcleo de simulación portable.
