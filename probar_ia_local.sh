#!/usr/bin/env bash
# Pruebas rápidas del CERBERO (con la página ya encendida: bash encender.sh)
# Uso:  bash probar_ia_local.sh
URL="http://127.0.0.1:8080"
MODELO="taller-ia"
BIEN=0
MAL=0

resultado() {
  if [ "$1" = "ok" ]; then
    echo "  [OK]  $2"
    BIEN=$((BIEN + 1))
  else
    echo "  [MAL] $2"
    MAL=$((MAL + 1))
  fi
}

echo "1) Ollama solo local"
if ss -ltn 2>/dev/null | grep 11434 | grep -q '127.0.0.1'; then
  resultado ok "escucha en 127.0.0.1:11434"
else
  resultado mal "Ollama no escucha solo en 127.0.0.1 (bash configurar_ollama_local.sh)"
fi

echo "2) Página y modelos por nginx"
[ "$(curl -s -o /dev/null -w '%{http_code}' $URL/)" = "200" ] && resultado ok "página 200" || resultado mal "la página no responde"
TAGS=$(curl -s $URL/api/tags)
echo "$TAGS" | grep -q "\"$MODELO" && resultado ok "modelo $MODELO disponible" || resultado mal "no está $MODELO"

echo "3) Rutas peligrosas bloqueadas"
[ "$(curl -s -o /dev/null -w '%{http_code}' -X POST $URL/api/pull -d '{}')" = "403" ] && resultado ok "/api/pull bloqueado (403)" || resultado mal "/api/pull no está bloqueado"
[ "$(curl -s -o /dev/null -w '%{http_code}' -X DELETE $URL/api/delete -d '{}')" = "403" ] && resultado ok "/api/delete bloqueado (403)" || resultado mal "/api/delete no está bloqueado"

echo "4) Entrar con otro Host/Origin (como el docente por IP)"
CODIGO=$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: 192.168.56.229:8080' -H 'Origin: http://192.168.56.229:8080' $URL/api/tags)
[ "$CODIGO" = "200" ] && resultado ok "acepta la petición por IP" || resultado mal "por IP responde $CODIGO"

echo "5) Cotización con herramientas (puede tardar)"
INICIO=$(date +%s.%N)
RESP=$(curl -s $URL/api/chat -H 'Content-Type: application/json' -d "{
  \"model\": \"$MODELO\", \"stream\": false,
  \"messages\": [{\"role\": \"user\", \"content\": \"TV Samsung 50 pulgadas enciende con sonido pero sin imagen. Cliente Juan Pérez.\"}],
  \"tools\": [{\"type\":\"function\",\"function\":{\"name\":\"add_quote_item\",\"description\":\"Agrega un ítem con precio en Bs\",\"parameters\":{\"type\":\"object\",\"properties\":{\"description\":{\"type\":\"string\"},\"type\":{\"type\":\"string\"},\"unitPrice\":{\"type\":\"number\"}},\"required\":[\"description\",\"type\",\"unitPrice\"]}}}]
}")
FIN=$(date +%s.%N)
SEG=$(echo "$FIN - $INICIO" | bc 2>/dev/null || echo "?")
if echo "$RESP" | grep -q '"tool_calls"'; then
  resultado ok "el modelo usó herramientas (${SEG} s)"
elif echo "$RESP" | grep -q '"content"'; then
  resultado ok "el modelo respondió sin herramientas (${SEG} s)"
else
  resultado mal "sin respuesta: $RESP"
fi

echo
echo "Resultado: $BIEN bien, $MAL mal"
