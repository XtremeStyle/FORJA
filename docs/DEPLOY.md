# Despliegue objetivo — Netlify + Render + Neon

No se ha publicado ningún servicio. Esta guía debe ejecutarse desde una cuenta autorizada; confirmar disponibilidad, cuotas y condiciones gratuitas actuales antes de activar el despliegue. No agregar métodos de pago si el requisito es permanecer en el nivel gratuito.

1. Crear un repositorio GitHub. No subir `.env`, `.local`, artefactos de revisión ni datos reales. Ejecutar `npm install` y versionar el lockfile tras revisar dependencias; sustituir la instalación de CI por `npm ci`.
2. Crear base PostgreSQL en Neon, una base exclusiva de FORJA y un usuario de aplicación con los permisos mínimos compatibles con las migraciones. Configurar en Render `FORJA_JDBC_URL=jdbc:postgresql://<host>/<db>?sslmode=require`, `FORJA_DB_USER`, `FORJA_DB_PASSWORD`. Usar el formato JDBC de Neon, no pegar secretos en Git. Para una operación real, separar rol de migración y rol de runtime.
3. Crear el servicio Docker de Render con raíz `backend`, `render.yaml` o la configuración equivalente. Seleccionar plan gratuito si sigue disponible. Verificar `GET /api/health` y las migraciones en el log. La instancia gratuita puede entrar en reposo, por lo que la apertura del portal no debe depender del API.
4. Crear sitio Netlify desde el repositorio. Variable `FORJA_API_ORIGIN=https://<servicio>.onrender.com` sin ruta. `frontend/scripts/configure-hosting.mjs` genera `_redirects`: `/api/*` se reenvía al backend y el resto mantiene el routing SPA. Confirmar que el proxy transmite Origin, Set-Cookie y Cookie correctamente, no los cachea ni modifica atributos. Esta compatibilidad no se verificó aquí.
5. En Render definir `FORJA_PUBLIC_ORIGIN=https://<sitio>.netlify.app` exactamente, sin barra final, y `FORJA_COOKIE_SECURE=true`. La cookie de producción es __Host-forja_session, HttpOnly, Secure, Path=/, SameSite=Lax, 12 horas. No habilitar CORS abierto. Registrar, iniciar sesión, recargar, cerrar sesión, probar CSRF, comprobar cookies y sesión en DevTools desde el origen público real. Swagger documenta endpoints; el guard de origen protege mutaciones y la UI Swagger directa del backend requiere usar el origen autorizado; usar cliente REST para pruebas controladas. Desactivar Swagger público cuando corresponda (`FORJA_SWAGGER=false`, evaluar también API docs).
6. Antes de anunciar la web, completar `QUALITY_GATES.md`. No afirmar hosting gratuito garantizado indefinidamente ni disponibilidad universal: hay cuotas, suspensión por inactividad, cambios de proveedor y requisitos de navegador/WebGL.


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

No publicar si alguna prueba unitaria está en rojo, omitida o no ejecutada; exigir CI verde y contrato Spring/PostgreSQL real con base de prueba. El auditor de dist solo permite los cinco módulos de runtime del árbol `legacy/` enumerados en `frontend/scripts/audit-publish.mjs`; la antigua interfaz permanece en la revisión local. Comprobar que el build oficial satisface este aislamiento. Los documentos de traspaso, contexto, manifest y evidencias son privados o de revisión, no assets de producción. Ver `TRANSFER_AUDIT.md` y verificar las cuotas actuales antes de publicar.
