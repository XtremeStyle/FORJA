# FORJA 0.50 — minijuego de programación: relevo de balizas

**Fecha:** 6-dic-2026. **Base:** `f76b90f` (campaña local de tres capítulos).

## Cambios

- Academy suma el sexto reto, **Relevo de balizas**: el robot activa dos balizas en orden, llega a la meta y debe resolver el trayecto con un ciclo de instrucciones.
- La simulación muestra las balizas, su estado de activación y el progreso accesible durante la ejecución. La ayuda explica la regla del reto.
- El DSL cerrado cuenta instrucciones ejecutadas expandidas, valida el orden y el uso de ciclos en Java y JavaScript, y rechaza rutas inválidas antes de premiarlas.
- La progresión y Championship reconocen seis circuitos; Career deriva el total del catálogo y conserva sus condiciones de graduación.
- Flyway V10 amplía las restricciones de IDs de Academy y Championship para `relay`.

## Verificación

- Suite estricta: **190/190**, cero fallos, cancelaciones, skips o TODO.
- Preview/paridad Java–JS: seis catálogos y **306** resultados acotados comparados; persistencia V10 y comprobaciones de Championship aprobadas.
- Integración HTTP loopback: inteligencia **23/23**, Championship **27/27**, contrato **35/35**.
- Maven/JUnit: `clean verify -DfailIfNoTests=true`, **31/31**, cero fallos, errores o skips; reporte estricto aprobado.
- PostgreSQL 17 desechable: migraciones **V1–V10** aplicadas en orden y restricciones `chk_academy_challenge_v3` / `chk_champ_challenge_v2` presentes.
- Build Angular/Vite y auditoría de `dist`: **79 archivos**, 4.681.643 bytes raw, presupuesto aprobado. `audit:public`: **90 archivos**, 465.623 bytes raw, aprobado. `npm audit`: **0 vulnerabilidades**.
- Smoke Playwright contra `http://192.168.1.16:4200/academy/index.html`: seis retos, dos balizas, solución de 11 pasos; cero errores JS o recursos estáticos fallidos. **Sin capturas ni videos.**
- API `/api/health` y Academy respondieron HTTP 200; servidor `ng serve`, PID 332289, sigue activo.

## Alcance y continuidad

El circuito es un ejercicio determinista de lógica sobre cuadrícula con instrucciones cerradas; no ejecuta código arbitrario ni controla hardware. No cambia el renderer predeterminado ni la física opcional.

Siguiente prioridad: mejoras web de scroll/animación e interfaz, personalización y recompensas, y continuar desacoplando la emisión visual tras el contrato `RenderAdapter`. La campaña de tres capítulos y seis retos de Academy ya están integrados.
