# Trazabilidad académica — Aulas de Ciudad (ciclo 3)

Matriz provisional basada en los contenidos que el titular ha comunicado. Falta la rúbrica/temario oficial completo; no afirmar cobertura de TODO el curso, calificación garantizada ni certificación. Pedir al titular los requisitos académicos oficiales cuando estén disponibles y completar la matriz con evidencia verificable. La revisión local no sustituye la demostración de Spring/Angular compilados.

| Concepto | Evidencia en el repositorio | Validación pendiente |
|---|---|---|
| Java, POO, encapsulamiento | `backend/src/main/java/dev/forja/auth/AuthService.java`, `workshop/WorkshopService.java`, `academy/VirtualProgram.java` | **Implementado**; faltan revisión de diseño y recorrido académico |
| Interfaces y polimorfismo | `AuthStore`, `BlueprintStore`, `ModuleStore`, `CompletionStore` y sus adaptadores JDBC | Demostrar contrato con tests independientes |
| Abstracción y composición | Servicios de dominio, catálogos y repositorios, configuración inyectada | Justificar composición frente a herencia artificial |
| Excepciones | `AuthException`, `http/ApiErrors.java` | Contratos de errores del runtime Spring |
| Algoritmos y estructuras de control | `academy/VirtualProgram.java`, retos acotados, verificación y paridad Java/JS | Nuevos retos y pruebas de límites |
| CRUD | Workshop, configuraciones, selección cosmética | Verificar mismo flujo en API Spring real |
| SQL, relaciones, constraints, transacciones | Migraciones Flyway V1–V9 ejecutadas sobre PostgreSQL 17; repositorios JDBC | **Ejecutado**; revisar planes de consulta y optimizar consultas críticas |
| Spring, REST, DI | `config/DomainConfig.java`, `http/*Controller.java`; Spring Boot 3.5.16 inició contra PostgreSQL local | **Build y runtime verificados**; ampliar MockMvc y browser cross-stack |
| Seguridad y autenticación | Dominio auth, cookies, `SecurityConfig`; filtro JSON limitado a 8 KiB; contrato HTTP 35/35 | **Parcial, probado localmente**; límites tras proxy, correo/recuperación, HTTPS y revisión de seguridad siguen pendientes |
| Swagger / OpenAPI | springdoc declarado en `backend/pom.xml` | Pendiente de validar especificación generada y ejemplos reales |
| Angular, TypeScript | Componentes, routes, servicios y signals en `frontend/src/app`; `npm run build` y 96 pruebas unitarias verdes; arena Three optativa | **Build verificado**; migrar vistas estáticas de juego a Angular sigue pendiente |
| UI, CSS, SVG, accesibilidad | Templates, Tailwind, apertura, Scroll Motion, controles | Verificar en navegadores y dispositivos físicos |
| Git y CI | `.github/workflows/check.yml`, `.gitignore`, commits `01e71cb` y `70caefa`; `frontend/package-lock.json`; `mise.toml` | **Git y lockfile implementados**; ejecutar/confirmar workflow CI remoto pendiente |
| Testing | JUnit; Node unitarias 96/96; contrato API 35/35; Chromium manual; auditor de reportes JUnit | **Suites locales ejecutadas**; `npm run test:browser` valida 4 combinaciones de renderer y viewport |
| Despliegue | Dockerfile y Compose local; scripts de arranque; artefacto Angular auditado (1,23 MB raw / 372 kB gzip aprox.) | Pendiente seleccionar host vigente y verificar límites, CORS/CSRF, HTTPS y URL pública |

No introducir frameworks, patrones o herencia exclusivamente para hacer más larga esta lista. Para la sustentación, preparar un recorrido registro -> Workshop CRUD -> Academy validada -> Career -> Championship -> Arena invitada, Swagger, base relacional y ejecución de pruebas. Mostrar cómo el servidor rechaza acciones no autorizadas. La aplicación no tiene clasificación de combate verificada ni código arbitrario de usuarios. No usar secretos ni datos de producción en una demostración.
