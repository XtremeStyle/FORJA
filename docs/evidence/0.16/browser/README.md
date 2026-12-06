# Evidencia de navegador 0.16

Capturas generadas por `frontend/tests/engine/browser-check.mjs` en Chromium headless con SwiftShader. Los perfiles móvil son emulación táctil Chromium; no son fotografías ni mediciones de teléfonos reales.

La aplicación de revisión se sirvió desde `http://192.168.1.16:4200/`, enlazada a esta IPv4 privada; la respuesta API y la prueba completa del mismo origen LAN están archivadas abajo.

- [Escritorio](desktop.png)
- [Móvil vertical con joystick al lado derecho](mobile-portrait.png)
- [Móvil horizontal](mobile-landscape.png)
- [Bienvenida de FORJA en escritorio](welcome-desktop.png)
- [Bienvenida de FORJA en móvil](welcome-mobile.png)
- [Acceso/login en escritorio](login-desktop.png)
- [Resultado JSON de la matriz de navegador](browser-check.json)
- [Pruebas unitarias, regresión, Maven y build](../tests/)
- [Contrato de 35 verificaciones Spring/PostgreSQL](../spring-postgresql-contract.txt)
- [Contrato de 35 verificaciones para el origen LAN](../spring-postgresql-lan-contract.txt)

Las capturas muestran una partida local real ejecutada en el navegador. La suite también confirma que conducción y mecanismo aceptan dos punteros simultáneos, que `touchcancel` y eventos de ciclo de vida liberan los controles, y que preferencias de lado/anclaje se guardan. El renderer Three aparece solo para regresión comparativa; la experiencia normal usa el renderer heredado de producción.
