#!/usr/bin/env bash
# Compila la página y la publica con nginx en Docker (puerto 8080).
# Uso:  bash encender.sh
set -e
cd "$(dirname "$0")"

# Docker con o sin sudo
DOCKER="docker"
if ! docker info >/dev/null 2>&1; then
  DOCKER="sudo docker"
fi

if ! curl -s http://127.0.0.1:11434/api/version >/dev/null; then
  echo "Aviso: Ollama no responde en 127.0.0.1:11434 (sudo systemctl start ollama)."
fi

if [ ! -d node_modules ]; then
  echo "Instalando dependencias..."
  npm install
fi

echo "Compilando CERBERO..."
npm run build

echo "Levantando contenedor Docker..."
$DOCKER compose up -d --force-recreate

sleep 1
CODIGO=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8080/ || true)
echo "Página: $CODIGO · Modelos: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8080/api/tags || true)"
echo "CERBERO disponible en http://localhost:8080"
IP=$(hostname -I 2>/dev/null | awk '{print $1}')
if [ -n "$IP" ]; then
  echo "Desde otra máquina de la red: http://$IP:8080"
fi
