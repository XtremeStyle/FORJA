# FORJA 0.16 — Controles táctiles y calidad de revisión

**Estado:** mejora táctil implementada y automatizada; stack local verificado. No representa la finalización de la migración gráfica, el rediseño integral ni el multijugador.

## Cambios

- Joystick táctil fijo o flotante; sensibilidad, zona muerta, escala, opacidad y lado configurables y persistidos en el dispositivo.
- Distribución vertical de pulgares: joystick y acciones en lados opuestos; el ajuste de lado invierte efectivamente la posición. La orientación horizontal conserva objetivos de acción de al menos 48 CSS px.
- `TouchInput` conserva la separación entre la simulación y el DOM. Un dedo puede conducir mientras otros mantienen el mecanismo y activan el turbo.
- El estado de entrada se libera en `pointerup`, `pointercancel`, pérdida de captura, cambio de orientación, `blur`, documento oculto, pausa y desmontaje. Un fallo de captura también libera la reclamación.
- Ajustes incluyen restablecimiento de controles táctiles. La lectura de preferencias valida y acota valores guardados.
- Se integró `scenes.css` como estilo global de Angular; desapareció el aviso de hoja de estilos no localizada sin eliminar la transición de páginas.
- Se preparó un modo de revisión móvil LAN: Angular se enlaza a una sola IPv4 privada RFC1918; la API mantiene su puerto limitado a loopback y PostgreSQL no publica puerto del host. La defensa CSRF acepta solo orígenes exactos explicitados. No se cambió el firewall.

## Verificación reproducible

Resultados del 6 de diciembre de 2026 en esta revisión:

| Comprobación | Resultado |
| --- | ---: |
| Pruebas frontend estrictas | 101/101; cero omitidas, canceladas o TODO |
| `scripts/check_local.py` | 16/16 suites aprobadas |
| Maven `clean verify -DfailIfNoTests=true` | 30/30 JUnit; cero fallos/errores/omitidas |
| Contrato HTTP contra Spring Boot + PostgreSQL | 35/35 con origen loopback y 35/35 con origen LAN privado |
| Chromium: renderer × desktop/vertical/horizontal | 6/6; pantalla, activos, controles y pausa/resume |
| Pruebas Chromium táctiles por perfil móvil | multitouch, posición, persistencia, cancelación, orientación, `blur` y visibilidad |
| Build Angular + auditoría de publicación | aprobado; 56 archivos, 1,245,505 B raw, ~376,629 B gzip estimado |
| `npm audit` completo | 0 vulnerabilidades; `npm ci` reproducible |

Las capturas y el JSON de navegador están en [`evidence/0.16/browser`](evidence/0.16/browser/README.md), incluida la bienvenida y el login de Angular. La suite de Chromium usa emulación de dispositivo y SwiftShader; no equivale a pruebas físicas. En esa ejecución el medidor del juego informó 8 FPS escritorio, 22 vertical y 13 horizontal con WebGL, y 4, 12 y 14 con Three respectivamente. El valor fluctúa y corresponde a renderizado por software; no se debe presentar como rendimiento de un móvil real ni como un objetivo alcanzado. GPU física, memoria de dispositivo y temperatura no se midieron.

Los resultados unitarios completos y los 35 controles del contrato están archivados en [`evidence/0.16/tests`](evidence/0.16/tests/).

## Actualización de seguridad del frontend

La auditoría encontró avisos nuevos en dependencias transitivas de herramientas de desarrollo. `npm audit fix` no podía corregirlos respetando el rango bloqueado por Angular CLI; la opción automática proponía degradar Angular 21 a Angular 18. Se conservaron Angular y su arquitectura y se fijaron `glob 14.0.6`, `minimatch 11.0.10` y `tar 8.0.2` con `overrides`. Se movió el pin aislado de mise a Node 22.12.0, compatible con Angular 21 y requerido por la rama segura de `tar`. Tras regenerar el lockfile, `npm ci` y `npm audit` aprobaron con cero vulnerabilidades. Las versiones corregidas están respaldadas por los [avisos de glob](https://github.com/advisories/GHSA-qxr8-q827-836c), [minimatch](https://github.com/advisories/GHSA-3924-r96c-gp9w) y [tar](https://github.com/advisories/GHSA-25mm-r35j-6hgm).

## Stack local

Se levantaron contenedores oficiales de Spring Boot y PostgreSQL, Flyway ejecutó el esquema, `/api/health` informó `spring-postgresql` y el contrato cruzado pasó sus 35 verificaciones. Angular se compiló y el cliente se probó en Chromium. No se usaron credenciales de demostración en el informe.

Para iniciar la vista LAN: `scripts/run_lan_review.sh`; en esta sesión la dirección es `http://192.168.1.16:4200/`. Para detener esta sesión revisora, ejecuta `scripts/stop_local.sh`: verifica el PID registrado contra el ejecutable y la carpeta del proyecto antes de detener Angular, luego para API y PostgreSQL. Si inicias Angular en una terminal propia, `Ctrl+C` también lo detiene; ejecuta después `scripts/stop_local.sh` para parar API y PostgreSQL. El script usa el IPv4 privado de la ruta local o `FORJA_LAN_IP` y nunca enlaza `0.0.0.0`. Acceso desde otro equipo requiere que comparta la misma red privada y que la red permita tráfico local al puerto 4200; no se modifican las reglas del firewall.

## Pendientes constatados

- Probar comodidad, fatiga y tiempos de respuesta en teléfonos/tabletas físicos, incluyendo personas zurdas; los controles siguen siendo configuraciones de botones y no incluyen reasignación individual de cada acción.
- Medir FPS sostenidos, percentiles de frame time, consumo térmico, memoria y latencia con GPU real de gama media y modesta.
- La integración del renderer experimental Three sigue bajo el umbral de rendimiento observado en este navegador; no se adopta como renderer por defecto. Rapier continúa siendo candidato/bench, no la física de producción.
- Continúan pendientes los bloques mayores del Prompt Maestro V3: rediseño de las secciones web, evolución de la campaña y arenas, persistencia/progresión ampliada, recuperación/verificación de correo, y multijugador online. Esta intervención no declara esos trabajos terminados.
