#!/usr/bin/env bash
# Deja Ollama solo local (127.0.0.1), con el modelo cargado 1 hora, sin la nube,
# y crea el modelo taller-ia con el Modelfile del proyecto.
# Uso:  bash configurar_ollama_local.sh
set -e
cd "$(dirname "$0")"

MODELO="taller-ia"
BASE="qwen2.5-coder:1.5b"

if ! command -v ollama >/dev/null 2>&1; then
  echo "Ollama no está instalado. Instálalo con: curl -fsSL https://ollama.com/install.sh | sh"
  exit 1
fi

# 1) Configuración del servicio (systemd)
if command -v systemctl >/dev/null 2>&1 && systemctl list-unit-files | grep -q '^ollama.service'; then
  echo "Configurando el servicio de Ollama (pide la clave de sudo)..."
  sudo mkdir -p /etc/systemd/system/ollama.service.d
  sudo tee /etc/systemd/system/ollama.service.d/zz-local.conf >/dev/null <<'EOF'
[Service]
Environment="OLLAMA_HOST=127.0.0.1:11434"
Environment="OLLAMA_KEEP_ALIVE=1h"
Environment="OLLAMA_NO_CLOUD=1"
EOF
  sudo systemctl daemon-reload
  sudo systemctl restart ollama
else
  echo "No se encontró el servicio ollama en systemd."
  echo "Inicia Ollama así:  OLLAMA_HOST=127.0.0.1:11434 OLLAMA_KEEP_ALIVE=1h OLLAMA_NO_CLOUD=1 ollama serve"
fi

# 2) Esperar a que Ollama responda
echo -n "Esperando a Ollama"
for i in $(seq 1 30); do
  if curl -s http://127.0.0.1:11434/api/version >/dev/null; then
    break
  fi
  echo -n "."
  sleep 1
done
echo
curl -s http://127.0.0.1:11434/api/version || { echo "Ollama no responde en 127.0.0.1:11434"; exit 1; }
echo

# 3) Modelo base (solo si falta)
if ! ollama list | awk '{print $1}' | grep -qx "$BASE"; then
  echo "Descargando $BASE (~1 GB)..."
  ollama pull "$BASE"
fi

# 4) Crear el modelo con num_thread = núcleos de esta máquina
HILOS=$(nproc)
TEMPORAL=$(mktemp)
sed "s/^PARAMETER num_thread .*/PARAMETER num_thread $HILOS/" Modelfile > "$TEMPORAL"
ollama create "$MODELO" -f "$TEMPORAL"
rm -f "$TEMPORAL"

echo
echo "Listo: modelo $MODELO creado con $HILOS hilos."
ollama show "$MODELO" --parameters
echo
echo "Ollama escucha en:"
ss -ltn 2>/dev/null | grep 11434 || true
