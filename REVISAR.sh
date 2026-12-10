#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v java >/dev/null 2>&1; then echo 'Instala Java 21 para revisar localmente.' >&2; exit 1; fi
if [ ! -f preview/forja-preview.jar ]; then
  if command -v node >/dev/null 2>&1 && command -v javac >/dev/null 2>&1; then
    echo 'Preparando el adaptador de revisión por primera vez (JDK + Node)…'
    sh RECONSTRUIR_PREVIEW.sh >/dev/null
  else
    echo 'Falta preview/forja-preview.jar. Instala JDK 21 y Node 22, o usa ./INSTALAR.sh con Docker.' >&2
    exit 1
  fi
fi
printf '%s\n' 'Abre http://127.0.0.1:8787 en el navegador cuando aparezca FORJA preview. Ctrl+C para detener.'
exec java -jar preview/forja-preview.jar . 8787 .local/forja --demo
