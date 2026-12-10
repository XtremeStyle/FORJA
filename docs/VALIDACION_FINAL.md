# Validación de FORJA FINAL VER

Referencia local del 8 de diciembre de 2026 con Java 21, Spring Boot 4.2.0, PostgreSQL 17.12, Node 22.12 y Chromium.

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

## Identidad de la Fundición

Validación del 9 de diciembre de 2026 con la imagen de entrega, Spring Boot, PostgreSQL y HTTPS local.

- El build de Angular pasó la comprobación de tipos y la auditoría de archivos públicos. El paquete inicial pesa 267,62 kB y estima 73,52 kB de transferencia. El renderizador alternativo y Rapier mantienen su carga diferida.
- Pasaron 210 pruebas de frontend, 39 casos de Spring y 47 comprobaciones del contrato REST. Se ejecutaron las 14 migraciones en una base nueva. Una segunda prueba conservó una cuenta al actualizar de V10 a V14.
- Se verificaron las vistas principales en Firefox a 320 y 1.366 px. Chromium completó ocho escenas en escritorio y móvil, seis combinaciones de pantalla y renderizador para Arena, ciclos del Taller y la prueba física de Rapier. Las pruebas móviles automatizadas usan emulación.
- `npm audit` reportó cero avisos. Las comprobaciones de cuentas incluyeron persistencia, recuperación de uso único, revocación y separación de sesiones. El correo se probó con un receptor local. Quedan pendientes Safari en iOS, teléfonos físicos y la aceptación en la URL pública.

- La portada, el catálogo y los capítulos usan vistas de los mismos archivos GLB que entrega el Taller. Las cuatro imágenes WebP suman 126 KiB. La portada solicita primero el Atlas y difiere las vistas de los capítulos y del catálogo.
- Las escenas de Arena, Taller y Academia controlan el encuadre según la posición del scroll. La prueba en navegador cambia esa posición, compara el avance del barrido y comprueba la variante de movimiento reducido. La apertura se inicia desde su propio botón.
- La prueba de campaña usa una cuenta de prueba en PostgreSQL y recorre los dos finales. Firmar abre la mesa de relés y modifica el calor de la primera ronda. Rechazar conserva el cierre contra Atlas. _(La mesa de relés se sustituyó después por la ceremonia de firma y sello, sin calor inicial.)_
- El tema «Turno de colada» se renderiza con Web Audio. La prueba mide contraste rítmico, atenuación durante la narración, menor intensidad en el descanso y silencio en pausa. La prueba usa el mezclador real de Chromium.

## Revisión jugable

La revisión del 9 de diciembre pasó 213 pruebas de frontend y 39 pruebas de Spring. Se probaron las vistas en Chromium y Firefox, con móvil emulado. El arranque sobre una base nueva aplicó las 14 migraciones.

- La portada reproduce la apertura de puertas al entrar por primera vez en la pestaña. La misma apertura se puede repetir y se desactiva con la preferencia de movimiento reducido. El movimiento de portada y capítulos responde al desplazamiento.
- El perfil usa la fotografía del portafolio, con sus metadatos retirados, y enlaza los cuatro repositorios públicos del autor.
- La Arena modifica la pose del mecanismo durante la carga y el impacto. Los impactos y la cercanía cambian la banda sonora entre Ronda, Presión y Sobrecarga. La prueba en Chromium llegó a Sobrecarga usando los controles del juego.
- La prueba del laboratorio recorrió una colisión paso a paso, recuperó un borrador al cambiar de circuito y recargar, completó el primer circuito y comprobó su registro en PostgreSQL. También abrió el entrenamiento GHOST desde la terminal del hangar.


## Fundición IX y Web Audio 1.4.0

La entrega verifica 216 pruebas de frontend, 29 de Arena, sonido y repetición y 39 de Spring. El contrato REST pasó 47 comprobaciones sobre PostgreSQL 17 y HTTPS local, con las 14 migraciones aplicadas. La auditoría npm reportó cero vulnerabilidades.

- Se comprobó la apertura, el acceso como invitado, el barrido al desplazar los capítulos, el perfil y el visor 3D con puntero y teclado. El ensayo de móvil usa emulación.
- La campaña llegó al capítulo seis con una cuenta de prueba. Se verificaron el cierre oficial y el contrato de Lucifer tras obtener el sello. La prueba recorrió la mesa de relés y observó que el rival se mueve en la Arena. _(Posteriormente el contrato pasó a firma y sello; la observación del rival en la Arena sigue vigente.)_
- El módulo de audio conserva las huellas publicadas en el manifiesto del paquete. La prueba de Chromium verifica reproducción, música por escena, intensidad en cuatro capas, efectos, atenuación por narración y liberación en pausa. El motor se sirve desde el mismo origen y genera los recursos en el dispositivo.


## Revisión previa a publicación

- Angular compiló en modo de producción con 276,96 kB de carga inicial y 76,03 kB de transferencia estimada. Three.js y Rapier siguen en módulos diferidos.
- Pasaron 212 pruebas de frontend, 29 de Arena, repetición y sonido, 39 de Java y 9 del verificador de pruebas. El contrato HTTP pasó 49 comprobaciones sobre HTTPS y PostgreSQL 17. La API arrancó contra Neon con TLS y las 14 migraciones.
- Se verificaron el registro, login por correo, recuperación con enlaces de un uso, revocación de sesiones y guardados de campaña simultáneos. La entrega de correo se probó con un receptor local.
- El escaneo de Git no encontró secretos. OSV revisó 81 dependencias Java de ejecución sin coincidencias. La auditoría npm de producción reportó cero vulnerabilidades. La cadena de compilación de Angular conserva cuatro alertas moderadas relacionadas con el analizador de selectores CSS.
- Las cuatro cuentas persistentes de revisión se comprobaron por correo. La cuenta 4 abre el capítulo final y el contrato, con los chasis disponibles. La grabación aportada para ese contrato se conserva en la copia local. La distribución pública usa «Pacto de Acero».
- En la simulación de equilibrio se cruzaron los diez chasis en 270 duelos de IA, con tres posiciones iniciales y ambos lados de la pista. Atlas pasó de 25 a 9 victorias en 27 duelos y Céfiro pasó de 22 a 9. Es una medición de la IA en la Fundición.
