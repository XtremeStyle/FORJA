# Despliegue de FORJA en un solo origen

El Dockerfile de la raíz compila Angular, ejecuta las pruebas Java y publica los archivos del juego desde Spring. El WebSocket usa el mismo host y la misma cookie que el portal. La vista previa local de Java/HSQLDB sirve para las pruebas sin red.

1. Construye la imagen desde la raíz con docker build -t forja-full . Usa una base exclusiva de PostgreSQL y conserva las credenciales en variables del servicio.
2. En Render se puede partir de render.yaml. Define FORJA_JDBC_URL, FORJA_DB_USER, FORJA_DB_PASSWORD y FORJA_PUBLIC_ORIGIN. El origen debe coincidir exactamente con la URL HTTPS pública, sin barra final. Conserva FORJA_COOKIE_SECURE=true y FORJA_SWAGGER=false.
3. Valida la ruta /api/health, las migraciones Flyway, los enlaces internos y la recarga directa de las rutas Angular. Prueba registro, sesión y dos pilotos online desde navegadores independientes con la URL pública autorizada.
4. Mantén PostgreSQL fuera del filesystem del servidor. Render ofrece WebSocket sobre HTTPS y su plan gratuito duerme tras 15 minutos sin tráfico. PostgreSQL gratuito de Render caduca a los 30 días. No se ha activado una cuenta ni un servicio público. [WebSocket en Render](https://render.com/docs/websocket) · [Condiciones del plan gratuito](https://render.com/docs/free)

La configuración Netlify y API aparte se conserva para el portal HTTP. La ruta online requiere un proxy que acepte la actualización a WebSocket o la imagen de un solo origen.

## Enlaces de cuenta

La recuperación y verificación se habilitan cuando el servicio tiene FORJA_MAIL_WEBHOOK y FORJA_MAIL_API_KEY. El adaptador recibe una petición HTTPS con autorización Bearer y un JSON con los campos to, template (reset o verify) y url. El adaptador autorizado entrega ese enlace al destinatario. La recuperación usa un enlace de un solo uso que vence en 15 minutos y revoca las sesiones previas al cambiar la contraseña. No habilites la entrega hasta validar el adaptador y los mensajes con una cuenta de revisión.

## Guardrails de peso (0.8)

El ZIP de traspaso incluye evidencias históricas por decisión del titular. El árbol servido no las contiene. Ejecutar `cd frontend && npm run audit:public` antes de construir. `npm run build` compila Angular y ejecuta la auditoría sobre `dist/forja/browser`; si falla, no publicar. La regla rechaza evidencias, pruebas, docs, archivos privados, mapas fuente, ZIP/JAR/SQL/logs y enlaces simbólicos; límites iniciales de 1,5 MiB para public y 6 MiB para dist, además de límites por archivo y del budget inicial Angular. Revisión del build Angular pendiente de ejecución en Omarchy; no confundir estos límites con condiciones de los proveedores. Mantener lazy load, compresión y caché para recursos versionados; evitar cachear API o datos de sesión. No configurar llamadas periódicas de mantenimiento para eludir reposo gratuito.


## Championship / V9

Ejecutar migración V9 en staging PostgreSQL y verificar constraints, concurrencia de primeras inserciones/mejoras y retirada inmediata del alias público. El endpoint público solo devuelve 20 filas de usuarios que optaron por compartirlas; no cachear datos personales ni exponer programas. Se requiere sesión y CSRF en cambios; las marcas se calculan en el servidor y tienen límite de mutaciones por piloto. No usar polling ni keepalive para eludir suspensión del servidor. Evaluar cuota y planes actuales antes del despliegue; no se ha validado el comportamiento real de los proveedores.

## Cinematic Experience

Servir `assets/scenes.css` con los recursos estáticos. Comprobar transición normal entre documentos same-origin y rutas Angular, entrada inicial con intro aprobada, reduced motion, fallback en navegadores sin View Transitions y navegación hacia atrás/adelante. No incluir `evidence/etapa12/*.wav` en dist. La voz y Web Audio requieren compatibilidad y gestos; probar volumen/mute, suspensión de pestaña y consumo de CPU en dispositivos físicos. No se ha validado ningún proveedor ni build en esta etapa.

## Etapa 13: condiciones gratuitas revisadas (05-12-2026)

- Netlify, plan Free basado en créditos: 300 créditos/mes con tope estricto; la documentación indica 15 por publicación de producción, 20 por GB de transferencia y 2 por 10.000 peticiones. Reservar margen para otras categorías de consumo; usar previews autorizados y publicar solo hitos probados. No confundir la estimación gzip del árbol público con el tráfico mensual real.
- Render Free: 750 horas por workspace/mes, reposo tras 15 minutos sin solicitudes o mensajes WebSocket, reactivación que puede tomar aproximadamente un minuto, filesystem efímero y reinicios posibles. Render desaconseja usar su servicio gratuito para producción que requiera SLA. Postgres gratuito de Render tiene caducidad de 30 días, por eso la propuesta usa Neon. No usar keepalive artificial; el proxy puede devolver HTML/errores de arranque, probar login/reintentos. No usar SMTP directo en Render gratuito (puertos 25/465/587 bloqueados); evaluar un proveedor autorizado con API HTTPS y cuota gratuita para correo, o mantener el acceso público restringido hasta resolverlo.
- Neon: plan gratuito con cuotas y suspensión de compute; la documentación consultada presenta diferencias en la cifra de almacenamiento entre sus páginas. Confirmar la cuota efectiva del panel al crear el proyecto; diseñar con margen conservador, sin polling ni escrituras por frame. Verificar conexiones TLS, tamaño del pool, límites y recuperación de migración. No crear servicios sin autorización.
- El objetivo es una **demo académica pública** a $0 dentro de cuotas, no disponibilidad perpetua ni garantía comercial. Pruebas de integración nativas obligatorias antes de publicación. Revisar manualmente plan, gastos, logs, datos privados, cookies HTTPS, CSRF y límites de JSON. No activar recargas ni planes pagos.

Fuentes oficiales: https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/ ; https://www.netlify.com/pricing/ ; https://render.com/docs/free ; https://neon.com/docs/introduction/plans . Las condiciones pueden cambiar; verificar en el momento de despliegue.


## Gate final antes de publicar

No publicar si alguna prueba unitaria está en rojo, omitida o no ejecutada; exigir CI verde y contrato Spring/PostgreSQL real con base de prueba. El auditor de dist solo permite los módulos de runtime del árbol `legacy/` enumerados en `frontend/scripts/audit-publish.mjs`; la antigua interfaz permanece en la revisión local. Comprobar que el build oficial satisface este aislamiento. Los documentos de traspaso, contexto, manifest y evidencias son privados o de revisión, no assets de producción. Ver `TRANSFER_AUDIT.md` y verificar las cuotas actuales antes de publicar.
