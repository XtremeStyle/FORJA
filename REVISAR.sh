#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v java >/dev/null 2>&1; then echo 'Instala Java 21 para revisar localmente.' >&2; exit 1; fi
printf '%s\n' 'Abre http://127.0.0.1:8787 en el navegador cuando aparezca FORJA preview. Ctrl+C para detener.'
exec java -jar preview/forja-preview.jar . 8787 .local/forja --demo
