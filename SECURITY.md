# Seguridad de FORJA

Usa una instalación local con una base desechable para verificar un problema. Para comunicar un hallazgo que afecte a cuentas o datos, contacta al mantenedor por un canal privado y omite credenciales, cookies y datos personales.

- En producción, HTTPS, HSTS, CSP, bloqueo de marcos y cookies `__Host-` limitan el acceso a la sesión. Las mutaciones requieren origen exacto y una cabecera propia. Swagger solo se habilita para revisión local.
- PostgreSQL guarda derivados de contraseñas y tokens. El inicio de sesión rota la cookie, el cierre de sesión la revoca y un restablecimiento invalida las sesiones anteriores. Los mensajes de recuperación usan enlaces de duración limitada.
- Las consultas parametrizadas, las restricciones de la base y las comprobaciones del servidor separan los datos por propietario. La Academia interpreta un conjunto cerrado de instrucciones virtuales.
- La API aplica límites de intentos y tamaño. El backend envía una sola representación por sala y fotograma. Un proceso de validación separado verifica las sesiones activas del duelo.
- Las respuestas de cuenta se sirven con `Cache-Control: no-store`. Solo los archivos con huella de contenido reciben caché de larga duración.

La base, las credenciales y las evidencias locales quedan excluidas de Git. Para publicación hacen falta credenciales del proveedor, confirmación de la IP de cliente tras el proxy, pruebas de correo y una comprobación de restauración. Consulta [despliegue](docs/DEPLOY.md).
