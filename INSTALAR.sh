#!/usr/bin/env bash
# FORJA installer for local review.
# Checks the tools the project needs, offers to install the missing ones with the
# system package manager (always asking first), then starts the full application.
# Usage: ./INSTALAR.sh [--demo]
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
mode=${1:-}
if (( $# > 1 )) || [[ -n "$mode" && "$mode" != --demo && "$mode" != --check ]]; then
  printf 'Uso: %s [--demo | --check]\n' "$0" >&2
  exit 2
fi

say() { printf '%s\n' "$*"; }
missing=()
command -v docker >/dev/null 2>&1 || missing+=(docker)
docker compose version >/dev/null 2>&1 || missing+=("docker-compose-plugin")
command -v curl >/dev/null 2>&1 || missing+=(curl)
command -v git >/dev/null 2>&1 || missing+=(git)

if (( ${#missing[@]} == 0 )); then
  if ! docker info >/dev/null 2>&1; then
    say 'Docker está instalado pero el motor no responde.'
    say 'En Linux:  sudo systemctl enable --now docker'
    say 'En macOS:  abre Docker Desktop (o ejecuta: colima start)'
    exit 1
  fi
else
  say "Faltan herramientas: ${missing[*]}"
  if command -v pacman >/dev/null 2>&1; then
    plan=(sudo pacman -S --needed docker docker-compose curl git)
    service=arch
  elif command -v apt-get >/dev/null 2>&1; then
    plan=(sudo apt-get update "&&" sudo apt-get install -y docker.io docker-compose-v2 curl git)
    service=debian
  elif command -v dnf >/dev/null 2>&1; then
    plan=(sudo dnf install -y docker docker-compose curl git)
    service=fedora
  elif command -v brew >/dev/null 2>&1; then
    plan=(brew install docker docker-compose curl git)
    service=mac
  else
    say 'No reconozco tu gestor de paquetes. Instala Docker con Compose, curl y git, y vuelve a ejecutar este archivo.'
    say 'Windows: instala Docker Desktop y usa Git Bash. macOS: Docker Desktop o colima + brew.'
    exit 1
  fi
  say "Se ejecutará: ${plan[*]}"
  printf '¿Instalar ahora? [s/N] '
  read -r answer
  case "$answer" in
    s|S|si|sí|y|Y|yes) ;;
    *) say 'Cancelado. Nada se ha modificado.'; exit 1;;
  esac
  if [[ "$service" == debian ]]; then
    sudo apt-get update
    sudo apt-get install -y docker.io docker-compose-v2 curl git
  else
    "${plan[@]}"
  fi
  if [[ "$service" == arch || "$service" == debian || "$service" == fedora ]]; then
    sudo systemctl enable --now docker
    if ! id -nG "$USER" | grep -qw docker; then
      sudo usermod -aG docker "$USER"
      say "Se añadió $USER al grupo docker. Cierra la sesión y vuelve a entrar (o reinicia) para aplicarlo."
    fi
  fi
  if [[ "$service" == mac ]]; then
    say 'En macOS necesitas un motor: abre Docker Desktop o instala colima (brew install colima) y ejecuta: colima start'
  fi
fi

if ! docker info >/dev/null 2>&1; then
  say 'El motor de Docker aún no responde. Inícialo y vuelve a ejecutar ./INSTALAR.sh'
  exit 1
fi

if [[ "$mode" == --check ]]; then
  say 'Dependencias listas: docker, compose, curl y git.'
  exit 0
fi

say 'Dependencias listas. Arrancando FORJA…'
if [[ -n "$mode" ]]; then exec ./FORJA.sh "$mode"; else exec ./FORJA.sh; fi
