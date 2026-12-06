# Auditoría final de traspaso — FORJA 0.13.0

**Veredicto:** apto para continuar el desarrollo en Codex/Omarchy. No apto todavía para una publicación de producción. La versión original de Engineering Release se conserva; este paquete añade correcciones de traspaso sin alterar el juego ni la intro aprobada. No es una etapa gráfica nueva.

## Estado actualizado — 6 de diciembre de 2026

Los pendientes P0 de compilación de esta auditoría ya cambiaron de estado: `frontend/package-lock.json` está versionado; Angular/Vite build y auditoría de `dist` pasan; Maven `clean verify -DfailIfNoTests=true` ejecutó **30/30 JUnit** y `check_junit_reports.py` aprobó los XML frescos. El workflow remoto de GitHub Actions aún no se ejecutó/verificó.

`python3 scripts/check_local.py` (sin `--browser`) pasó **16/16 suites**, incluidas **223 comprobaciones HTTP** sobre el adaptador local `java-jdbc-local`, bases temporales independientes, 254 resultados de programas Java/JS y cinco catálogos. Esas pruebas HSQLDB no acreditan por sí mismas Spring/PostgreSQL. Después, se ejecutó `tests/stack_contract.py` contra un Spring Boot real conectado a PostgreSQL 17 en un contenedor desechable: Flyway inicializó la base fresca y los **35/35 checks** pasaron (CSRF/origen, sesión/ownership, petición sobredimensionada 413, XP verificado, privacidad y revocación); el proceso y contenedor se eliminaron. No valida todavía proxy de producción, recuperación de cuenta, límites de tasa ni seguridad/despliegue productivo. La prueba de navegador Rapier pasó **1/1** en Chromium/SwiftShader; no se hizo recorrido de portal con navegador en esta pasada ni verificación en hardware físico.

La repetición inicial de la suite combinada encontró que el mock de `Game.setPaused` en `tests/arena/replay.test.mjs` omitía el `clock` que la instancia real siempre crea. Se completó el mock y se añadió la aserción de reset; la suite completa arena/replay/cinemática luego pasó **28/28**. No se cambió la conducta del producto.

## Correcciones efectivas

- Angular: solo se permite copiar `audio.js`, `data.js`, `engine.js`, `render3d.js` y `replay.js` de la carpeta legacy en el build público; el resto de la interfaz antigua permanece en la revisión local. Se comprobaron los imports estáticos relativos y el árbol de assets simulado; el build Angular real sigue pendiente.
- Publicación: auditor reforzado contra documentos de traspaso, archivos privados, evidencias, secretos, artefactos de desarrollo, symlinks y rutas legacy no permitidas. `.gitignore` y `.dockerignore` reforzados. El histórico completo se conserva fuera de la distribución. Swagger desactivado por defecto en producción, habilitable explícitamente para revisión local. Las contraseñas de ejemplo no deben convertirse en cuentas públicas.
- CI: npm ci requiere lockfile real. Gate Node estricto; Maven clean verify + revisión estricta de informes Surefire/Failsafe; pruebas del propio auditor. No se ejecutó GitHub Actions en un repositorio remoto.
- `tests/stack_contract.py`: contrato reproducible para registro/login/logout, aislamiento, propiedad, CSRF, JSON inválido/grande, XP, clasificación privada y revocación de sesiones. Por defecto exige el adaptador Spring/PostgreSQL; la ejecución local usa la opción explícita `--adapter java-jdbc-local`. La herramienta exige confirmar una base desechable y un origen loopback. No ejecutarlo contra cuentas/datos reales.
- `PROMPT_CODEX.md`: instrucción inicial completa y priorizada. `MANIFEST.sha256`: integridad de los archivos del ZIP privado.

## Resultado de las pruebas de esta auditoría

| Suite | Resultado | Evidencia en `evidence/transfer-audit/` |
|---|---:|---|
| Node frontend | 96/96, 0 fallos, 0 omitidas, 0 TODO, 0 canceladas | frontend-unit-final.txt |
| Node arena + replay + cinemática | 28/28, 0 fallos, 0 omitidas, 0 TODO, 0 canceladas | arena-unit-final.txt |
| Auditor de JUnit (fixtures Python, no JUnit real) | 7/7 | quality-gate-unit.txt |
| Dominio Java/SQL de revisión | 188 comprobaciones | java-sql-parity.txt |
| Paridad Java/JS | 254 programas y 5 catálogos | java-sql-parity.txt |
| Regresiones motor | 9 grupos | legacy-regression.txt |
| HTTP revisión | 188 comprobaciones, 9 suites, bases independientes | auth-http/ y http-rest/ |
| Contrato de integración | 35/35 en ejecución local, repetida desde runner | contract-runner/http-contract.txt |
| Prueba negativa real del gate Node | RECHAZO esperado con exit 1 por test skip | negative-skipped-test.txt |
| Auditoría árbol público | 65 archivos, 393918 bytes raw, 139393 bytes gzip estimado, sin fallos | public-budget-final.json |
| Selección simulada de assets producción | 43 archivos, 274447 bytes raw, 102117 bytes gzip estimado | staged-assets.json |

Las pruebas se ejecutaron en suites separadas; no se afirma que toda la cadena se haya completado en una única ejecución. Los fixtures que deliberadamente simulan errores prueban que la auditoría los detecta; su rechazo esperado no es una falla de la aplicación. La última prueba de navegador de portal y arena corresponde a la Etapa 13, antes de estos cambios de empaquetado/gates; no se repitió en esta corrección. No se cambió la lógica de negocio, la intro ni el motor de juego. El árbol público no equivale a transferencia inicial ni al futuro bundle Angular.

## Puerta de calidad obligatoria

Todo caso unitario debe ejecutarse y pasar. Cero fallos, errores, cancelaciones, skips, TODO o suites vacías. No se consideran exitosas las suites que no se ejecutaron, quedaron bloqueadas o se interrumpieron. Si hay fallo, reproducirlo, corregir la causa, añadir regresión y ejecutar de nuevo la suite completa correspondiente antes de seguir. No deshabilitar pruebas, eliminar assertions o aceptar `continue-on-error`. Los fallos iniciales y su resolución deben quedar registrados; no ocultarlos con reintentos automáticos. El auditor Node verifica tanto el exit code como los contadores TAP. El auditor JUnit verifica XML fresco de Maven, casos y contadores, incluido rechazo de reintentos fallidos. No usar `-DskipTests`, `-Dmaven.test.skip=true`, `@Disabled`, `.skip`, `.todo` ni filtros que excluyan casos obligatorios. Si una prueba requiere infraestructura faltante, el gate se mantiene pendiente y debe resolverse esa infraestructura.

Comandos desde la raíz:

```sh
python3 scripts/check_local.py
python3 scripts/check_local.py --browser
node frontend/scripts/strict-tests.mjs
node frontend/scripts/strict-tests.mjs tests/arena/units.mjs tests/arena/replay.test.mjs tests/cinematic/units.mjs
python3 -m unittest discover -s tests -p test_quality_gate.py
mvn -B -f backend/pom.xml clean verify -DfailIfNoTests=true
python3 scripts/check_junit_reports.py backend/target
```

Tras reconstruir el JAR, `python3 scripts/check_local.py --http-only contract` prueba el contrato local. Contra Spring real y una base PostgreSQL desechable, con `FORJA_COOKIE_SECURE=false` y el origen de desarrollo configurado:

```sh
python3 tests/stack_contract.py --base http://127.0.0.1:8080 --origin http://localhost:4200 --adapter spring-postgresql --disposable
```

El gate de publicación exige además ejecución nativa de Angular, integración PostgreSQL/Flyway, HTTPS y pruebas de regresión sobre el motor elegido, navegadores y dispositivos físicos. Configurar protección de ramas en GitHub para exigir el CI verde antes de integrar cambios. Revisar dependencias, versiones, licencias y vulnerabilidades. No omitir pruebas por cuota o bloqueo del proveedor.

## P0: lo que Codex debe resolver antes de añadir más funcionalidades

1. Revisar dependencias, confirmar el workflow remoto de GitHub Actions y mantener Angular/Spring/JUnit en CI. Ya están verificados `package-lock.json`, build Angular/Vite y Maven/JUnit local (30/30); la aprobación del workflow remoto aún falta.
2. Las migraciones se aplicaron con Flyway a una base PostgreSQL 17 desechable y el contrato Spring/PostgreSQL local pasó 35/35, incluidos ownership, sesiones/CSRF, límite JSON 413, XP y privacidad. Aún verificar concurrencia, proxy, reactivación del servidor, recuperación de cuenta, rate limiting y seguridad productiva.
3. Verificar que dist excluya toda la interfaz legacy y contexto privado, y que la aplicación siga funcionando. No publicar la revisión HSQLDB ni el JAR de preview.
4. Comparar PlayCanvas+Rapier, PlayCanvas+Ammo y Three.js+Rapier; migrar un solo motor con mediciones, conservar regresiones y preservar el portal. Hardware real, escucha real, accesibilidad, dispositivos y partidas humanas aún pendientes.
5. Despliegue académico gratuito autorizado, revisión de cuotas actuales y URL pública probada; sin garantía de disponibilidad ilimitada. Rúbrica oficial del curso aún por contrastar.

## Archivos a trasladar

Solo el ZIP final (código, docs, pruebas, evidencias históricas, revisión local), opcionalmente su checksum externo. No mezclar ZIPs de etapas anteriores. Extraer el contenido del directorio raíz en la carpeta de proyecto de Omarchy, incluyendo archivos ocultos, tras comprobar que no sobrescribe trabajo del usuario. `sha256sum -c MANIFEST.sha256` valida el contenido extraído. Enviar a Codex el texto de `PROMPT_CODEX.md`. El documento de contexto profesional es interno y está excluido de Git público.
