# FORJA 0.52 — reconstrucción desde 0.51

La entrega se desarrolló sobre el repositorio original a partir de 0.51 y recuperó alcance del traspaso mediante implementaciones nuevas. Los archivos originales Retorno 04 y Retorno 05 seguían ausentes. Ver [procedencia de la base](CONTINUIDAD_0.51.md).

## Experiencia

- Una dirección visual industrial vincula portada, centro, acceso, Arena, Taller, laboratorio modular, Academia, Carrera, Equipamiento, Championship y Duelo online. El centro y la portada animan la ilustración principal conforme avanza la vista en navegadores compatibles.
- Portada, centro y las ocho vistas de juego comparten la lógica de Scroll Motion. Se liberan los observadores al cambiar de ruta y se respeta el movimiento reducido. En Arena, el HUD y los controles de combate permanecen fuera de los efectos de entrada.
- Brasa y Céfiro se suman al catálogo. Los diez chasis usan arte propio y tienen GLB descargables desde el Taller. Las 80 combinaciones de chasis y parejas de módulos siguen las reglas y desbloqueos del laboratorio. Se pueden guardar los diez chasis en diseños y favoritos.
- Refrigerante y Capacitor se suman a los cuatro módulos de Arena. Sus efectos se resuelven en el dominio con los mismos límites de calor y carga del combate.

## Campaña y juego online

- La campaña tiene seis capítulos y progreso personal hasta el último capítulo completado. El invitado conserva su avance en el navegador. En cuenta, los guardados se sincronizan con el servidor y los reintentos se mantienen asociados a esa cuenta. No se conceden XP ni recompensas competitivas.
- El contrato de ficción del sexto capítulo ofrece firmar o rechazar. Firmar abre el duelo contra la Sombra de la Fundición, con cuatro fases reconocibles y sin alterar la economía del juego. Rechazar conserva el cierre contra Atlas.
- Duelo online ofrece salas por código, dos pilotos autenticados, posiciones y daño decididos por Spring, telemetría, teclado y mandos táctiles. Pausa la simulación cuando falta un piloto y permite reconectar. Las partidas son de exhibición y no se guardan en PostgreSQL. La simulación online tiene sus propias reglas y todavía no comparte todas las mecánicas de Arena.
- PostgreSQL recibe las migraciones V11 (campaña), V12 (chasis que antes solo aparecían en Arena) y V13 (Brasa y Céfiro). El adaptador HSQLDB carga las mismas restricciones en revisión local.

## Acceso y entorno de despliegue

- La recuperación y verificación de correo usan enlaces temporales de un solo uso. Cambiar la contraseña invalida las sesiones anteriores. Para entregar correo real se debe configurar el adaptador autorizado, descrito en [despliegue](DEPLOY.md).
- El Dockerfile de la raíz reúne frontend y Spring para mantener el portal, las cookies y WebSocket en un solo origen.

## Cierre pendiente

Quedan la entrega pública de correo con un proveedor autorizado, la paridad completa entre Arena y online, la matriz de rúbrica oficial, sesiones de rendimiento y pruebas de comodidad/balance en celulares, tabletas y mandos físicos, y una publicación pública verificada. Las pruebas locales y el contenedor de un solo origen no certifican la operación pública. Ver [despliegue](DEPLOY.md).
