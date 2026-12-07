# FORJA 0.51 — Scroll Motion en el centro de operaciones

**Fecha:** 6-dic-2026. **Base:** `44f2d59` (Academy: Relevo de balizas).

## Cambios

- El hub usa el sistema compartido de Scroll Motion de la portada: los paneles de identidad, Arena, modos, Championship y perfil aparecen al entrar en el área visible; la barra superior indica el avance de lectura.
- La observación se libera al salir de la ruta, sin dejar barras, listeners ni `IntersectionObserver` duplicados durante navegación Angular.
- `prefers-reduced-motion` mantiene el contenido completamente visible y omite las transformaciones y el indicador animado.

## Verificación

- Suite estricta: **190/190**, cero fallos, cancelaciones, skips o TODO.
- Playwright Chromium en el servidor existente: portada → hub → portada, reveals y barra única; el hub también permanece visible con movimiento reducido. Cero errores JS y recursos fallidos. Sin capturas/videos.
- Build Angular/Vite y auditorías de `dist` y `public`: aprobados; `npm audit`: **0 vulnerabilidades**.
- El servidor sigue activo (PID 332289); `/api/health` y las rutas web respondieron HTTP 200.

## Continuidad

Esta entrega amplía el Scroll Motion de la aplicación Angular. Las vistas estáticas Arena, Workshop, Academy, Career, Equipment y Championship todavía conservan sus estilos/transiciones propios. Próximo: extender la presentación compartida con cuidado a esas páginas y trabajar personalización/recompensas sin duplicar estado del servidor.
