# Despliegue de FORJA

El contenedor de la raíz publica Angular, la API Spring y el WebSocket desde un único origen. La aplicación usa Java 21 y PostgreSQL 17 con migraciones Flyway. El duelo online conserva las salas en memoria de una instancia y pierde las partidas en curso tras un reinicio.

## Opciones gratuitas

| Opción | Qué aloja | Límite operativo |
| --- | --- | --- |
| **Render Web Service + Neon** | Toda la aplicación en Docker y una base PostgreSQL externa. Es la ruta preparada con `render.yaml`. | Render Free ofrece 512 MB y 0,1 CPU, entra en reposo tras 15 minutos y documenta arranques de alrededor de un minuto. El PostgreSQL gratuito de Render vence a los 30 días. Neon publica 1 GB y 100 CU-horas mensuales por proyecto en su modalidad gratuita, con reposo de cómputo. |
| **Koyeb Free + Neon** | El mismo Dockerfile como servicio web con puerto 8080, HTTPS y WebSocket. | 512 MB y 0,1 vCPU, una instancia gratuita por organización y reposo tras una hora. |
| **Oracle Cloud Always Free** | Una VM con Docker detrás de un proxy TLS. Permite alojar también PostgreSQL o usar Neon. | Depende de capacidad y elegibilidad de la cuenta. El operador mantiene DNS, TLS, actualizaciones del sistema y copias de la base. Las instancias ociosas pueden ser recuperadas por el proveedor. |
| **GitHub Pages** | Archivos estáticos. Puede alojar una página de presentación. | FORJA completo requiere un servicio que ejecute Spring, gestione sesiones y exponga WebSocket. |

Fuentes oficiales consultadas el 8 de diciembre de 2026. [Render Free](https://render.com/docs/free) · [Planes Render](https://render.com/docs/compute-plans) · [Neon Free](https://neon.com/faqs) · [Koyeb Free](https://www.koyeb.com/docs/reference/instances) · [HTTPS y WebSocket en Koyeb](https://www.koyeb.com/docs/reference/edge-network) · [Oracle Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) · [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## Configuración de un solo origen

1. Prepara una base PostgreSQL exclusiva de FORJA. Usa la conexión **directa** para Flyway y el pool de la aplicación. Guarda el usuario y la contraseña por separado. Para una base remota con certificado de una CA pública, usa una URL como `jdbc:postgresql://HOST/DATABASE?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory&connectTimeout=8&socketTimeout=15`.
2. En Render, conecta el repositorio y usa el Blueprint de la raíz. Define `FORJA_JDBC_URL`, `FORJA_DB_USER`, `FORJA_DB_PASSWORD` y `FORJA_PUBLIC_ORIGIN` en la configuración del servicio. El origen debe coincidir con la URL pública HTTPS, sin barra final. El primer origen también construye los enlaces de correo.
3. En Koyeb, crea un Web Service desde el Dockerfile de la raíz. Expón 8080 en la ruta `/`, define las mismas variables y activa `SPRING_PROFILES_ACTIVE=production` con `FORJA_COOKIE_SECURE=true` y `FORJA_SWAGGER=false`.
4. Configura el correo y prueba ambos flujos con una cuenta de revisión. Comprueba registro, sesión, recarga directa de `/hub`, guardado del taller, partida con dos pilotos, revocación después de cerrar sesión y persistencia tras reiniciar el servicio.
5. Usa `/api/health` como chequeo periódico liviano. Consulta `/api/ready` en la verificación de despliegue para comprobar conectividad a PostgreSQL. Un chequeo periódico a la base consume la cuota de cómputo incluso sin jugadores.

El Blueprint limita la publicación automática a cambios con CI verde y ajusta la compilación de la JVM para el arranque con 0,1 CPU. En la prueba local con esa cuota y una base nueva, FORJA tardó 148 segundos en estar disponible. Incluye ese margen en una demostración. Su configuración de IP cliente usa `CF-Connecting-IP` en el ingress de Render. En otros hosts conserva la configuración por defecto hasta verificar qué cabecera reemplaza el proxy y restringir el acceso directo al contenedor. Para Koyeb y servidores propios, comprueba el aislamiento del límite de login entre dos clientes antes de abrir el acceso público. [Blueprint de Render](https://render.com/docs/blueprint-spec) · [Cabecera de cliente en Render](https://render.com/articles/host-pocketbase-on-render).

## Correo transaccional

Para Resend, configura `FORJA_RESEND_API_KEY` y `FORJA_MAIL_FROM` con un remitente de un dominio verificado. Su plan gratuito anuncia hasta 100 mensajes por día y 3.000 al mes. El dominio debe estar disponible para configurar sus registros DNS. Desactiva el seguimiento de clics para estos enlaces. La aplicación envía el enlace por HTTPS desde el servidor. [Precios de Resend](https://resend.com/pricing) · [API de correo](https://resend.com/features/email-api).

También se acepta un webhook HTTPS propio con `FORJA_MAIL_WEBHOOK` y `FORJA_MAIL_API_KEY`. Recibe `Authorization: Bearer …` y JSON con `to`, `template` y `url`. Configura un solo método. La recuperación vence en 15 minutos y revoca las sesiones anteriores al cambiar la contraseña. La verificación de correo vence en una hora. Cada enlace se acepta una vez.

## Verificación antes de publicar

`scripts/check_release.sh` construye la imagen y levanta PostgreSQL 17 temporal. Pasa por HTTPS de loopback, comprueba las migraciones y ejecuta registro/login/logout en Angular, persistencia, cabeceras, campaña, dos navegadores conectados a un duelo y las vistas de juego en escritorio y emulación móvil. Requiere Docker, OpenSSL, Node 22, las dependencias del frontend instaladas y Chromium. En CI se prepara Chromium automáticamente. `JAVA_TOOL_OPTIONS=-XX:TieredStopAtLevel=1 FORJA_RELEASE_CPUS=0.1 scripts/check_release.sh` permite reproducir el cupo de CPU y memoria de la instancia gratuita.

Antes de abrir el acceso real, repite la aceptación en la URL pública con tráfico representativo y correo real, configura copias de PostgreSQL y ensaya una restauración. Los planes gratuitos son adecuados para una demo de bajo tráfico. Los reinicios, los arranques en frío y las cuotas condicionan la disponibilidad.

## Guardrails de peso (0.8)

El ZIP de traspaso incluye evidencias históricas por decisión del titular. El árbol servido no las contiene. Ejecutar `cd frontend && npm run audit:public` antes de construir. `npm run build` compila Angular y ejecuta la auditoría sobre `dist/forja/browser`; si falla, no publicar. La regla rechaza evidencias, pruebas, docs, archivos privados, mapas fuente, ZIP/JAR/SQL/logs y enlaces simbólicos; límites iniciales de 1,5 MiB para public y 6 MiB para dist, además de límites por archivo y del budget inicial Angular. Estos presupuestos son del proyecto y las cuotas de la plataforma se miden por separado. Mantener lazy load, compresión y caché para recursos versionados; evitar cachear API o datos de sesión. No configurar llamadas periódicas de mantenimiento para eludir reposo gratuito.


## Championship / V9

Ejecutar migración V9 en staging PostgreSQL y verificar constraints, concurrencia de primeras inserciones/mejoras y retirada inmediata del alias público. El endpoint público solo devuelve 20 filas de usuarios que optaron por compartirlas; no cachear datos personales ni exponer programas. Se requiere sesión y CSRF en cambios; las marcas se calculan en el servidor y tienen límite de mutaciones por piloto. No usar polling ni keepalive para eludir suspensión del servidor. Evaluar cuota y planes actuales antes del despliegue; no se ha validado el comportamiento real de los proveedores.

## Cinematic Experience

Servir `assets/scenes.css` con los recursos estáticos. Comprobar transición normal entre documentos same-origin y rutas Angular, entrada inicial con intro aprobada, reduced motion, fallback en navegadores sin View Transitions y navegación hacia atrás/adelante. No incluir `evidence/etapa12/*.wav` en dist. La voz y Web Audio requieren compatibilidad y gestos; probar volumen/mute, suspensión de pestaña y consumo de CPU en dispositivos físicos. No se ha validado ningún proveedor ni build en esta etapa.

## Gate final antes de publicar

No publicar si alguna prueba unitaria está en rojo, omitida o no ejecutada; exigir CI verde y contrato Spring/PostgreSQL real con base de prueba. El auditor de dist solo permite los módulos de runtime del árbol `legacy/` enumerados en `frontend/scripts/audit-publish.mjs`; la antigua interfaz permanece en la revisión local. Comprobar que el build oficial satisface este aislamiento. Los documentos de traspaso, contexto, manifest y evidencias son privados o de revisión, no assets de producción. Ver `TRANSFER_AUDIT.md` y verificar las cuotas actuales antes de publicar.
