# Validación de FORJA FINAL VER

Prueba local del 8 de diciembre de 2026 con Java 21, Spring Boot 4.2.0, PostgreSQL 17.12, Node 22.12 y Chromium.

| Comprobación | Resultado |
| --- | --- |
| Compilación Angular y controles de publicación | Pasaron. El paquete inicial pesa 277,65 kB, con una transferencia estimada de 74,07 kB. Three y Rapier se cargan por separado. |
| Código y dominio | 206 casos de frontend, 28 de Arena y sonido, 39 de Java y 9 del verificador de pruebas. |
| PostgreSQL | 14 migraciones sobre una base nueva. Actualizar V10 a V14 conservó la cuenta de prueba. El contrato REST pasó sus 47 comprobaciones. |
| Cuentas y privacidad | Registro, inicio y cierre de sesión, cookie segura, CSRF, persistencia tras recarga, separación de cuentas, recuperación de un solo uso y revocación. Para la recuperación se usó un receptor de correo local de pruebas. |
| Demo académica | Docker Compose levantó el portal y OpenAPI mostró 27 rutas. |
| Dependencias | npm audit y OSV sin coincidencias en las versiones analizadas. OSV comprobó 81 dependencias Java de ejecución. |
| Modelos | Diez GLB aprobados por el validador de Khronos sin errores ni advertencias. Pasaron de 324.484 a 222.364 bytes en conjunto, una reducción del 31 %. |
| Rendimiento gráfico local | En entrenamiento con Intel HD Graphics 4600 y un lienzo de 1.081 × 394 px, 12 muestras por motor: WebGL 38 FPS como valor central (29–39), Three.js 33 FPS (27–37). Medición exploratoria de escritorio. |
| Arranque con recursos limitados | Imagen de entrega con 0,1 CPU y 512 MiB, compilación JVM ajustada y base nueva. Disponible en 148 s. El contenedor usó 140 MiB al terminar de arrancar. |
| Aplicación en Chromium | Portada en escritorio y emulación móvil. Perfil a 320, 390, 768 y 1.440 px. Campaña, dos pilotos por WebSocket, teclado, control táctil, reconexión y cierre de sesión en una sala activa. Ocho escenas revisadas en escritorio y móvil, con movimiento reducido. Seis combinaciones de tamaño y renderizador para Arena. Pasaron también los ciclos de reapertura del Taller y las pruebas de desplazamiento, colisión, vuelco, recuperación y repetición con Rapier. |

La versión se ejecutó en el contenedor de publicación con HTTPS local. Las pruebas móviles usan emulación y la entrega pública requiere confirmar el comportamiento del alojamiento, sus recursos y el correo transaccional. Ver [despliegue](DEPLOY.md).


## Pulido del portal y los juegos

- Perfil del desarrollador en Chromium a 1.280 px y emulación móvil a 320 px. Se verificó la lectura sin desplazamiento horizontal, la navegación por teclado y que «Saltar al contenido» conserve la página y mueva el foco.
- Scroll Motion compartido entre Angular y ocho escenas de juego. La preferencia de movimiento reducido se puede cambiar durante la visita. La barra de progreso se retira al salir de la escena. «Explorar» abre la sección de chasis y pone el foco en ella.
- Inicio de sesión con una comprobación de perfil pendiente. La respuesta antigua no puede borrar la sesión recién iniciada.
- El Duelo recupera la sala tras restaurarse una página y la Arena vuelve al hangar si la partida ya se liberó. Las pruebas automatizadas simulan los eventos de restauración del navegador y, en el Duelo, usan dos sesiones y una conexión WebSocket real.
