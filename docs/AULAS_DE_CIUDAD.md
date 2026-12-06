# Trazabilidad académica — Aulas de Ciudad (ciclo 3)

Matriz provisional basada en los contenidos que el titular ha comunicado. Falta la rúbrica/temario oficial completo; no afirmar cobertura de TODO el curso, calificación garantizada ni certificación. Pedir al titular los requisitos académicos oficiales cuando estén disponibles y completar la matriz con evidencia verificable. La revisión local no sustituye la demostración de Spring/Angular compilados.

| Concepto | Evidencia en el repositorio | Validación pendiente |
|---|---|---|
| Java, POO, encapsulamiento | `backend/src/main/java/dev/forja/auth/AuthService.java`, `workshop/WorkshopService.java`, `academy/VirtualProgram.java` | Explicar invariantes; revisión de diseño |
| Interfaces y polimorfismo | `AuthStore`, `BlueprintStore`, `ModuleStore`, `CompletionStore` y sus adaptadores JDBC | Demostrar contrato con tests independientes |
| Abstracción y composición | Servicios de dominio, catálogos y repositorios, configuración inyectada | Justificar composición frente a herencia artificial |
| Excepciones | `AuthException`, `http/ApiErrors.java` | Contratos de errores del runtime Spring |
| Algoritmos y estructuras de control | `academy/VirtualProgram.java`, retos acotados, verificación y paridad Java/JS | Nuevos retos y pruebas de límites |
| CRUD | Workshop, configuraciones, selección cosmética | Verificar mismo flujo en API Spring real |
| SQL, relaciones, constraints, transacciones | Migraciones Flyway V1–V9; repositorios preparados | Ejecutar sobre PostgreSQL, revisar planes de consulta |
| Spring, REST, DI | `config/DomainConfig.java`, `http/*Controller.java` | Compilar, ejecutar MockMvc y pruebas end-to-end |
| Seguridad y autenticación | Dominio autenticación, cookies, `SecurityConfig` | Body limit JSON, rate limits tras proxy, verificación/recuperación de correo, HTTPS y revisión de seguridad |
| Swagger / OpenAPI | springdoc declarado en `backend/pom.xml` | Validar especificación generada y ejemplos reales |
| Angular, TypeScript | Componentes, routes, servicios y signals en `frontend/src/app` | Build oficial y migración de las vistas estáticas de juego a Angular |
| UI, CSS, SVG, accesibilidad | Templates, Tailwind, apertura, Scroll Motion, controles | Verificar en navegadores y dispositivos físicos |
| Git y CI | `.github/workflows/check.yml`, `.gitignore` | Inicializar/continuar historial real, lockfile, CI verde |
| Testing | JUnit escritos, Java local, Node, HTTP, Playwright y paridad | Ejecutar JUnit con Maven, PostgreSQL y cobertura real |
| Despliegue | Dockerfile, compose, Netlify, Render, configuración Neon | URL real gratuita y validación de cuotas/seguridad |

No introducir frameworks, patrones o herencia exclusivamente para hacer más larga esta lista. Para la sustentación, preparar un recorrido registro -> Workshop CRUD -> Academy validada -> Career -> Championship -> Arena invitada, Swagger, base relacional y ejecución de pruebas. Mostrar cómo el servidor rechaza acciones no autorizadas. La aplicación no tiene clasificación de combate verificada ni código arbitrario de usuarios. No usar secretos ni datos de producción en una demostración.
