#!/usr/bin/env bash
# Detiene el contenedor de nginx del CERBERO.
set -e
cd "$(dirname "$0")"

DOCKER="docker"
if ! docker info >/dev/null 2>&1; then
  DOCKER="sudo docker"
fi

echo "Deteniendo CERBERO..."
$DOCKER compose down
echo "Servicio detenido."
