# FORJA · informe del pulido

| Componente | Por qué se usa | Alcance y límite |
| --- | --- | --- |
| Angular y TypeScript | Rutas, formularios accesibles, gestión de sesión y tipos para el dominio de la Arena. | Algunas vistas de juego siguen siendo módulos JavaScript independientes. Así pueden cargar el renderizador al entrar. |
| CSS y Tailwind | Reúnen las reglas de espaciado y estructura. El CSS define el movimiento y la identidad propia de cada escena. | La preferencia de movimiento reducido mantiene todo navegable con transiciones mínimas. |
| Spring Boot y PostgreSQL | Autenticación, reglas de progreso, sesiones, partidas online y almacenamiento de diseños. Flyway reproduce el esquema. | La simulación local corre en el cliente. El servidor valida los programas de la Academia. Las salas online viven en una instancia y se pierden si esta se reinicia. |
| WebGL y Rapier | WebGL dibuja los chasis. Rapier permite usar un motor físico separado y se descarga al solicitarlo. | La tasa de cuadros depende de la GPU, la resolución y el modo. Hay calidad adaptativa y movimiento reducido. La emulación móvil mide compatibilidad de interfaz, con un perfil distinto al de un teléfono físico. |
| Web Audio API | El navegador importa FORJA Audio 1.4.0 del mismo servidor. Un contexto de audio sincroniza cuatro capas de música, separa narración e impactos y limita voces simultáneas. | El navegador controla la reproducción automática. El primer gesto permite reanudar el contexto si estaba suspendido. El contrato usa el archivo aportado con un nodo de ganancia propio y el combate de Lucifer usa «El Último Titán». |
| Docker y Flyway | Compose reproduce el entorno de evaluación y Flyway aplica el esquema al iniciar PostgreSQL. | La base conserva los datos en su volumen. Un host gratuito puede pausar el servicio y tardar en reactivarlo. |
| SweetAlert2 y Lucide | Confirmaciones accesibles y avisos breves. El sprite sirve solo los iconos de línea usados en la interfaz. | Los errores junto a los campos siguen visibles para corregir el formulario. Los paneles de combate conservan sus propios controles. |

La experiencia de invitado incluye entrenamiento, duelos locales, el Taller de prueba y el primer circuito. La cuenta habilita guardado, campaña, copa, circuitos posteriores, carrera, identidad y competición. Las contraseñas se verifican con PBKDF2, las sesiones usan cookies inaccesibles desde JavaScript y el login limita intentos por origen y por identidad de cuenta, incluidos sus alias. La instancia admite HTTPS en producción y las credenciales sintéticas se habilitan mediante configuración explícita.

## Ruta de revisión con spoilers

1. En el hangar de la Arena, despliega **Terminal de mantenimiento**. Escribe **GHOST** y envía la clave. El acceso **Probar Eco** abre el entrenamiento del prototipo.
2. Para Lucifer, inicia sesión y entra en **Campaña**. Llega a **Fundición IX**, el capítulo seis, con el sello de la terminal en la misma pestaña. Pulsa el botón de inicio, abre el contrato, firma y resuelve la mesa de sellos. Al continuar entras al combate de F-09.
3. La cuenta de revisión `forja-demo-4` inicia con los primeros cinco capítulos guardados. Las otras tres permiten probar el recorrido desde cero.

El módulo sonoro pesa unos 58 kB y la grabación del contrato unos 378 kB. La grabación se solicita al abrir el documento. Su descarga queda fuera de la portada, la Academia y el combate normal. El artefacto completo pesa 5,73 MB, con una estimación de 2,32 MB comprimidos. Esas cifras incluyen motores y escenas de carga diferida. La instancia de prueba usó 232 MiB de su límite de 512 MiB al cerrar la suite HTTPS y PostgreSQL. Esa lectura corresponde al servidor, mientras que los FPS se miden en el navegador. La guía de publicación cubre el despliegue gratuito. Antes de publicar el audio, conviene confirmar los derechos de distribución del archivo aportado y comprobar el correo real y Safari en un dispositivo físico.
