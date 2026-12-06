# Hosting gratuito — revisión de condiciones vigentes

Fecha de consulta: 2026-12-06. Son límites comerciales cambiantes; confirmar el panel y condiciones legales antes de desplegar. Esta revisión no crea cuentas, no enlaza repositorios y no publica la aplicación.

## Comparativa para FORJA

| Servicio | Uso posible | Condición relevante observada | Encaje |
|---|---|---|---|
| Netlify Free | Angular estático/CDN | 300 créditos mensuales con límite rígido: 1 GB transferido cuesta 20 créditos, 10.000 solicitudes 2 créditos y cada deploy de producción 15. Sin recarga automática en Free. | Buen candidato para el frontend con hard cap de gasto; conservar la auditoría de distribución. |
| Vercel Hobby | Angular estático/CDN | Es gratis para proyectos personales; aplica límites de uso (p. ej. 4 CPU-h de funciones activas, 360 GB-h de memoria, un millón de invocaciones). Si se agota el cupo, puede haber que esperar al siguiente ciclo. | Alternativa válida para frontend personal; funciones no son el backend Spring persistente. |
| Render Free | Servicio HTTP Spring Boot | El servicio duerme tras 15 minutos sin tráfico y suele tardar cerca de un minuto al despertar; 750 horas gratuitas mensuales compartidas por workspace; sistema de archivos efímero. Render declara Free para hobby/pruebas y recomienda no usarlo para producción. | Sirve como etapa académica/demo con API stateless y aceptando frío/indisponibilidad; no cumple experiencia always-on. |
| Render Postgres Free | PostgreSQL | 1 GB y caduca 30 días después de crearlo, más 14 días de gracia antes de eliminarlo. | Rechazado para guardar cuentas de FORJA a largo plazo. |
| Neon Free | PostgreSQL administrado externo | En la página consultada ofrece 100 proyectos, 1 GB por proyecto, 100 CU-h por proyecto al mes y scale-to-zero después de 5 minutos inactivo; 5 GB/mes de egreso por proyecto. | Candidato más razonable para datos persistentes de una demo; hay que revisar cuotas y recuperación antes de producción. |
| Railway Free | App + base de datos/volumen | $0 con $1 de crédito de recursos por mes tras el trial; máximo publicado 1 vCPU y 0,5 GB RAM por servicio, 0,5 GB de volumen. Al terminar el trial/crédito las implementaciones pueden detenerse. Hobby es $5 mínimo al mes. | No lo considero costo cero continuo fiable para Spring+Postgres. |
| GitHub Pages | Archivos estáticos | Disponible con repositorio público en GitHub Free; publicado hasta 1 GB, límite blando de 100 GB/mes. La política indica que no debe usarse para transacciones sensibles como contraseñas. | Descartado para servir el login de FORJA aunque se alojara allí solo el frontend. |

## Propuesta para la etapa de publicación

Para una demo académica gratuita, probar **Netlify Free (frontend) + Render Free (API Spring stateless) + Neon Free (PostgreSQL)**. No es un compromiso de continuidad: Render duerme y su plan Free es para pruebas; el estado persistente vive en Neon, con copia de seguridad/exportación y revisión regular de cuotas. Mantener invitado funcionando cuando API o DB están dormidos. Antes de activar cuentas públicas verificar cookie `Secure`/`SameSite`, proxy same-origin `/api/*`, origen CSRF exacto, variables secretas, migraciones desde una base vacía, restauración de backup y rate limits detrás del proxy.

Los tres dominios/proyectos todavía no están conectados ni publicados. En esta intervención solo se dejó reproducible la compilación Angular y la arena en chunks estáticos; la API actual fue probada en local.

## Fuentes oficiales

- [Netlify planes y créditos](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/)
- [Vercel Hobby](https://vercel.com/docs/plans/hobby) y [límites de cuenta](https://vercel.com/docs/limits)
- [Render Free](https://render.com/docs/free) y [FAQ](https://render.com/docs/faq)
- [Neon límites Free](https://neon.com/blog/neon-free-plan-1-gb-per-project) y [planes](https://github.com/neondatabase/website/blob/main/content/docs/introduction/plans.md)
- [Railway pricing](https://docs.railway.com/pricing) y [página de planes](https://railway.com/pricing)
- [GitHub Pages límites y política](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
