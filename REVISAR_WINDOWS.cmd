@echo off
cd /d "%~dp0"
where java >nul 2>&1
if errorlevel 1 (
  echo Instala Java 21 y comprueba que java esta en PATH.
  pause
  exit /b 1
)
if not exist preview\forja-preview.jar (
  echo Falta preview\forja-preview.jar.
  echo Ejecuta RECONSTRUIR_PREVIEW.sh con Git Bash y Node 22, o usa INSTALAR.sh con Docker.
  pause
  exit /b 1
)
echo Abre http://127.0.0.1:8787 en el navegador cuando aparezca FORJA preview.
echo Pulsa Ctrl+C para detener el servidor.
java -jar preview\forja-preview.jar . 8787 .local\forja --demo
pause
