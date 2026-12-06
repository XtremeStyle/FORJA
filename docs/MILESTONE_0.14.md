# FORJA 0.14 — primer arranque del stack oficial

## Cambios y comprobaciones

- Checkpoint inicial del código acumulado: Git `01e71cb` (`chore: checkpoint FORJA 0.13.0 source`). Evidencias, `.env`, `.local/` y contexto privado permanecen fuera de Git.
- Toolchain reproducible local en `.mise.toml`: Node 20.20.2 y Maven 3.9.12; Java 21 del sistema. `frontend/package-lock.json` permite `npm ci`.
- Build Angular real corregido: `AuthForm` base usa `@Directive()` para que Angular compile sus features heredados. `npm run build` genera salida Angular en `frontend/dist/forja/browser`.
- Maven `clean verify -DfailIfNoTests=true`: BUILD SUCCESS; 30 JUnit ejecutadas, cero fallos/errores/skips. `scripts/check_junit_reports.py backend/target`: QUALITY PASS 30/30.
- Stack local arriba mediante Compose: PostgreSQL 17.12 y Spring Boot 3.5.16; Flyway validó y aplicó las 9 migraciones. La API queda en loopback `127.0.0.1:8080`, Angular dev en `127.0.0.1:4200`.
- `tests/stack_contract.py --adapter spring-postgresql --disposable`: 35/35 checks tras corregir una vulnerabilidad de agotamiento de memoria por cuerpos JSON grandes. El filtro limita JSON a 8 KiB antes de Jackson y devuelve 413.
- Capturas nuevas: `evidence/hito14/landing-desktop.png` (1440×1000) y `landing-mobile.png` (390×844), generadas desde Angular ejecutándose en Chromium.
- Tamaño del build en primer pase: inicial 270,90 kB / 72,61 kB gzip estimado; archivos del sitio 611.464 bytes / 205.843 gzip estimados. Estos son tamaños, no métricas de FPS/GPU.

## Seguridad y límites

`npm audit` encontró 11 avisos de dependencias transitivas de Angular CLI (10 moderate, 1 high). `npm audit fix` no los resuelve sin mover la CLI a otra versión principal; no se forzó downgrade de Angular ni se aplicaron overrides especulativos. Revisar en el siguiente upgrade compatible. El API no carga credenciales demo; el `.env` local tiene un secreto aleatorio ignorado por Git.

El aviso del build sobre `/assets/scenes.css` señala una hoja de transición cargada como asset externo; la compilación y auditoría `dist` pasan. Todavía no hay comparación medida de motores, integración de Rapier/PlayCanvas/Three, FPS de GPU, pruebas en teléfono, ni despliegue público. El HTML estático heredado sigue funcionando como transición y no se ha sustituido por Angular.

## Uso local

Con `.env` local configurado e instalaciones `mise install` + `cd frontend && npm ci`, usar `./scripts/run_local.sh`. Para parar Angular: Ctrl+C; luego `./scripts/stop_local.sh`. La parada conserva el volumen de PostgreSQL y las cuentas de prueba creadas durante el contrato, por lo que no deben considerarse datos de producción. No ejecutar `docker compose down -v` salvo que se quiera eliminar deliberadamente esa base desechable.
