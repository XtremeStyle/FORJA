# Continuidad de FORJA desde el hito 0.51

Auditoría del 8 de diciembre de 2026. Base de código revisada: `7aea1e8be47b952d6be5c32be1044c1316f195d8`. El nombre de la carpeta y los manifiestos de aplicación conservan el número 0.13.0. Git y el historial de hitos sitúan esta copia en 0.51.

## Procedencia

- El traspaso V2 pasó su manifiesto SHA-256 de siete entradas. Incluye una reconstrucción de 20 solicitudes, una matriz de 28 apartados, un inventario de cambios entre R04 y R05 y evidencia histórica de 16 suites de la vista previa.
- No se localizaron los fuentes originales de Retorno 04 ni Retorno 05 en los archivos FORJA disponibles. Los ZIP locales cercanos son la entrega 0.13.0, una copia del árbol 0.51 y dos copias idénticas de la auditoría de ese mismo árbol. Ninguno tiene el SHA-256 de R05: `ee4f83ad7e450f4f09f62c0a0834046b846463b773510ce3eabc35b439ee7f78`.
- El inventario R04→R05 registra 168 rutas nuevas y 33 modificadas, incluidas evidencias y archivos generados. En el Git 0.51 aparecen 0 de las rutas nuevas y 16 de las modificadas. Coincidir por nombre no demuestra que el contenido sea el de R05. El inventario tampoco incluye el delta completo 0.51→R04.
- Los resultados atribuidos a R05 (233 casos unitarios, 18 suites locales, 28 comprobaciones HTTP y 23 WebSocket) son históricos. Su suite de QA Spring usó HSQLDB. Las verificaciones de este informe se refieren al código de 0.51.

## Trabajo implementado y pendientes

| Peticiones del traspaso | Código disponible en 0.51 | Pendiente de recuperación o aceptación |
| --- | --- | --- |
| U01–U03. Juego, acceso y dos jugadores | Arena con práctica, IA y duelo local con entradas por piloto. Alta, sesión, salida e invitado. | Recuperación de cuenta y correo. R05 reportó una exhibición online vía REST/WebSocket. Faltan sus fuentes, paridad y aceptación con dos clientes de navegador. |
| U04–U06. Intro, identidad y Scroll Motion | Puertas metálicas con opción de omitir, logo propio y audio tras gesto. Scroll Motion en portada y centro de operaciones con movimiento reducido. | Revisar acabado y accesibilidad de las demás pantallas. Las referencias exactas de Claude descritas en el traspaso siguen sin identificar. |
| U07–U08. Taller y chasis | Ocho chasis procedurales en Arena. Taller con diseños guardados y módulos virtuales que afectan el entrenamiento. | Recuperar los GLB, el taller de 64 combinaciones y los cambios de persistencia V12 reportados en R05. Cerrar el diseño y las pruebas del robot especial. |
| U09–U11. Pacto y combate | Secreto de teclado «GHOST», eventos de arena, cuatro power-ups, calor, turbo y estado de daño por subsistema. | Pacto con firma, demonio, jefe y consecuencias. R05 reportó seis power-ups y más efectos de daño. Quedan balance humano y paridad de física. |
| U12–U14. HUD, historia, programación y controles | HUD configurable, controles multitáctiles, campaña local de tres capítulos, Academia de seis retos con DSL acotado, Carrera, equipamiento y clasificación de programación. | Recuperar los seis capítulos y su guardado por cuenta V13. Aceptar ergonomía con celulares, tabletas y mandos físicos. |
| U15–U16. Rendimiento, física y sonido | Bucle de simulación fijo, carga diferida, presupuesto de archivos, audio procedural y repetición local. Render heredado predeterminado y alternativas Three/Rapier optativas. | Perfil sostenido y comparativo en GPU real, equipos modestos y móviles. Escucha y mezcla en hardware real. |
| U17–U18. Stack académico y hosting | Angular, Java/Spring, PostgreSQL y migraciones Flyway V1–V10, con configuración de arranque local y del hosting. | Rúbrica oficial, operación pública, revisión de seguridad en el entorno de despliegue, WebSocket y condiciones reales de gratuidad. |
| U19–U20. Pruebas y entrega | Pruebas estrictas, verificación de compilación y contrato HTTP real. El flujo automático exige PostgreSQL 17 desechable para la API. | Validación de R05 y ejecución remota del flujo automático. Cierre de aceptación para la entrega completa. |

La evaluación de la base sigue los hitos [0.49](MILESTONE_0.49.md), [0.50](MILESTONE_0.50.md) y [0.51](MILESTONE_0.51.md), el [contrato Spring/PostgreSQL](../tests/stack_contract.py) y la [matriz académica disponible](AULAS_DE_CIUDAD.md).

## Orden de trabajo para retomar

1. Recuperar el ZIP auténtico de R05 y verificar su huella. Importar su delta en una rama separada y comparar con 0.51 antes de integrar. R04 es útil como punto intermedio si se localiza.
2. Volver a ejecutar compilación, suites estrictas, migraciones, pruebas de guardado por cuenta y partidas con dos clientes reales. Revisar en especial el salto V10→V13 y los reportes antiguos de QA.
3. Si los retornos siguen sin aparecer, reconstruir los cambios sobre 0.51 por etapas. Priorizar persistencia y campaña, luego juego online, pacto y acabado. El registro de nombres sirve para ubicar módulos y pruebas esperadas. Los resultados históricos sirven como referencia de aceptación.
4. Completar verificaciones de hardware, rúbrica académica y publicación antes de marcar la entrega final como aprobada.

## Validaciones reproducidas

- Node 22.12.0 y npm 10.9.0. Instalación limpia, 190 casos unitarios estrictos y compilación Angular/Vite aprobados. La auditoría npm arrojó cero coincidencias. El bloque Three.js conserva el aviso de tamaño superior a 500 kB y se carga de forma optativa.
- Java 21 y Maven 3.9.12. `clean verify` y validador estricto de informes JUnit: 31 de 31.
- PostgreSQL 17.12 desechable. Spring Boot 3.5.16 aplicó las migraciones Flyway V1–V10 desde una base vacía y el contrato HTTP pasó 35 de 35. El paso nuevo del flujo automático se ejecutó localmente contra otro contenedor vacío y repitió ese resultado. No se ejecutó en GitHub.
- Vista previa con HSQLDB. Pasaron las 16 suites de compilación, unidad, paridad e integración HTTP del primer recorrido. Los casos de navegador se verifican por separado. La ejecución completa inicial no tenía el módulo Python de Playwright.
- Chromium con ejecución nativa. Pasaron los escenarios de portada y centro en escritorio y dimensiones móviles con movimiento reducido, y las seis combinaciones de Arena (dos renderizadores por tres tamaños) con SwiftShader. La revisión de portal con APIs Java/HSQLDB pasó también tras corregir el selector de animación.

El resultado de cierre y los registros seleccionados acompañan al código cuando se distribuye como candidata.

## Rendimiento exploratorio en este equipo

Chromium sin ventana accedió a la GPU física Intel HD Graphics 4600 por ANGLE/Mesa. En entrenamiento contra IA, tras 15 segundos de calentamiento, se registraron 30 muestras a intervalos de un segundo. Ambos renderizadores trabajaron con un lienzo de 661 × 241 píxeles y escala adaptativa.

| Renderizador | Mediana de FPS | Mínimo de FPS | Mediana de llamadas de dibujo | Mediana de triángulos |
| --- | ---: | ---: | ---: | ---: |
| Heredado | 40 | 34 | 6 | 14.616 |
| Three.js optativo | 40 | 26 | 20 | 14.616 |

La muestra corresponde a un equipo, una escena y un recorrido con otras tareas de validación en ejecución. Quedan la medición sostenida de tiempos por cuadro, repetición controlada y pruebas sobre móviles y tabletas físicas. Rapier pasó su prueba funcional optativa 1 de 1 en Chromium/SwiftShader.
