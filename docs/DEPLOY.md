# Despliegue de FORJA

El contenedor de la raíz publica Angular, la API Spring y el WebSocket desde un único origen. La aplicación usa Java 21 y PostgreSQL 17 con migraciones Flyway. El duelo online conserva las salas en memoria de una instancia y pierde las partidas en curso tras un reinicio.

## Opciones gratuitas

| Opción | Qué aloja | Límite operativo |
| --- | --- | --- |
| **Render Web Service + Neon** | Toda la aplicación en Docker y una base PostgreSQL externa. Es la ruta preparada con `render.yaml`. | Render Free ofrece 512 MB y 0,1 CPU, entra en reposo tras 15 minutos y documenta arranques de alrededor de un minuto. El PostgreSQL gratuito de Render vence a los 30 días. Neon publica 1 GB y 100 CU-horas mensuales por proyecto en su modalidad gratuita, con reposo de cómputo. |
| **Koyeb Free + Neon** | El mismo Dockerfile como servicio web con puerto 8080, HTTPS y WebSocket. | 512 MB y 0,1 vCPU, una instancia gratuita por organización y reposo tras una hora. |
| **Oracle Cloud Always Free** | Una VM con Docker detrás de un proxy TLS. Permite alojar también PostgreSQL o usar Neon. | Depende de capacidad y elegibilidad de la cuenta. El operador mantiene DNS, TLS, actualizaciones del sistema y copias de la base. Las instancias ociosas pueden ser recuperadas por el proveedor. |
| **Vercel / Netlify** | Pueden servir el frontend Angular por separado. Vercel también ejecuta imágenes OCI como Functions. | Separar el frontend implica gestionar el origen del login y el WebSocket. Para llevar el servidor entero a Functions habría que validar el estado compartido de las salas entre instancias y las cuotas. Netlify Server está orientado a Node.js. |
| **GitHub Pages** | Archivos estáticos. Puede alojar una página de presentación. | FORJA completo requiere un servicio que ejecute Spring, gestione sesiones y exponga WebSocket. |

Documentación oficial. [Contenedores en Vercel](https://vercel.com/kb/guide/does-vercel-support-docker-deployments) · [Netlify Server](https://docs.netlify.com/build/server/get-started/) · [Render Free](https://render.com/docs/free) · [Planes Render](https://render.com/docs/compute-plans) · [Neon Free](https://neon.com/faqs) · [Koyeb Free](https://www.koyeb.com/docs/reference/instances) · [HTTPS y WebSocket en Koyeb](https://www.koyeb.com/docs/reference/edge-network) · [Oracle Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) · [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## Configuración de un solo origen

1. Prepara una base PostgreSQL exclusiva de FORJA. Usa la conexión **directa** para Flyway y el pool de la aplicación. Guarda el usuario y la contraseña por separado. Para una base remota con certificado de una CA pública, usa una URL como `jdbc:postgresql://HOST/DATABASE?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory&connectTimeout=8&socketTimeout=15`.
2. En Render, conecta el repositorio y usa el Blueprint de la raíz. Carga `forja.properties` en **Environment → Secret Files** de Render con las propiedades `spring.datasource.url`, `spring.datasource.username` y `spring.datasource.password`. Spring lee ese archivo en el servicio. Los demás hosts pueden usar `FORJA_JDBC_URL`, `FORJA_DB_USER` y `FORJA_DB_PASSWORD` como variables de entorno. El Blueprint usa Ohio para mantener el servidor cerca de Neon en `aws-us-east-2`. `FORJA_PUBLIC_ORIGIN` contiene el origen de la instancia publicada. Si creas otra instancia, reemplázalo por el nuevo dominio HTTPS. Si publicas en otro host, define `FORJA_PUBLIC_ORIGIN` con la URL pública HTTPS sin barra final. Ese origen también se usa en los enlaces de correo.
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

## Controles de publicación

- `npm run build` compila Angular y audita el contenido servido en `dist/forja/browser`. El control rechaza pruebas, documentos de trabajo, evidencias, archivos privados, mapas fuente, paquetes comprimidos y enlaces simbólicos. También comprueba el peso de los recursos. Ejecuta `npm run audit:public` en `frontend` para revisar únicamente el árbol de recursos públicos.
- Publica con la verificación de GitHub Actions aprobada y prueba desde la URL HTTPS real. Confirma que el navegador abre las rutas Angular al recargar, negocia el WebSocket, restaura la sesión con la cookie segura y recibe correo transaccional.
- En Championship, confirma con dos cuentas de prueba que la clasificación muestra solo los alias que se comparten de forma voluntaria y los retira al revocar el permiso. Evita cachear respuestas de la API y datos de sesión.
- Comprueba la primera visita a la portada, la navegación con Atrás y el movimiento reducido. La apertura pide autorización de reproducción al cargar y vuelve a intentarlo con el primer gesto si hace falta. Verifica que el motor `/assets/forja-audio/1.4.0/forja-audio.mjs` se sirva como JavaScript. [Política de reproducción de Chrome](https://developer.chrome.com/blog/autoplay/).
