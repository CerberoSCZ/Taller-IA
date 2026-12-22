# CERBERO · Atención y cotización para un taller de electrónica

**Autor:** Julio Fernando Patti Gutierrez

Aplicación web en **Vue 3 + Vite + Pinia** que ayuda a un taller de reparación de electrónica (TV, laptops, consolas, CCTV, fuentes) a atender clientes y armar cotizaciones en **bolivianos (Bs)** con una **IA local (Ollama)**. Todo funciona en la máquina, sin internet y sin servicios en la nube.

## Qué hace

- **Chat con CERBERO**, con dos modos:
  - **Cotización:** el modelo usa *herramientas* (tool calling) para llenar la orden de servicio (cliente, equipo, síntomas, diagnóstico, ítems con precio).
  - **Chat directo:** solo conversa y orienta al cliente, sin tocar la orden.
- **CRUD de órdenes de servicio:** crear, guardar, editar, borrar y buscar. Número correlativo `OS-2026-001`, estados *Pendiente → En revisión → Aprobado → Listo → Entregado*, días estimados, garantía, descuento y total.
- **CRUD del catálogo de servicios** con precios en Bs (el código no se puede repetir; "Restaurar base" vuelve al catálogo inicial).
- **Ticket de la orden:** se copia para WhatsApp (también por IP, sin HTTPS) o se imprime (solo la orden, en blanco y negro).
- **Exportar** el historial de órdenes en JSON.
- Los datos se guardan en el navegador (`localStorage`).
- Se adapta al celular (pestañas Chat / Orden).

## Requisitos

| Programa | Versión probada |
|---|---|
| Linux (Debian / Ubuntu / MiniOS) | — |
| Node.js y npm | Node 20 o superior |
| Ollama | 0.12 o superior |
| Modelo base | `qwen2.5-coder:1.5b` (~1 GB) |
| Docker con `docker compose` | solo para publicar con nginx |

## Instalación

```bash
# 1. Clonar e instalar dependencias
git clone <URL-del-repositorio> taller-ia
cd taller-ia
npm install

# 2. Ollama solo local + crear el modelo del proyecto (pide sudo)
bash configurar_ollama_local.sh

# 3a. Modo desarrollo (http://localhost:5173)
npm run dev

# 3b. O publicarlo con nginx en Docker (http://localhost:8080)
bash encender.sh
bash probar_ia_local.sh     # pruebas rápidas
bash apagar.sh              # detenerlo
```

`configurar_ollama_local.sh` hace lo siguiente:

- deja Ollama escuchando **solo en `127.0.0.1:11434`**;
- usa `OLLAMA_KEEP_ALIVE=1h` para que el modelo quede cargado una hora;
- usa `OLLAMA_NO_CLOUD=1` para no usar modelos de la nube;
- descarga `qwen2.5-coder:1.5b` si falta;
- crea el modelo **`taller-ia`** con el `Modelfile`, poniendo `num_thread` igual a los núcleos de la máquina.

## El modelo (Modelfile)

```
FROM qwen2.5-coder:1.5b
PARAMETER num_ctx 4096        # memoria de la conversación
PARAMETER num_thread 4        # el script lo cambia por nproc
PARAMETER temperature 0.3     # respuestas estables
PARAMETER top_p 0.8
PARAMETER repeat_penalty 1.1  # evita repeticiones
PARAMETER num_predict 512     # largo máximo de respuesta
SYSTEM (3 líneas): quién es, de qué temas habla y la respuesta fija para lo demás
```

La página elige `taller-ia` por defecto y le envía su `SYSTEM` (lo lee con `/api/show`), junto con el catálogo y la orden actual. Los parámetros salen del Modelfile; la página no envía `options`.

## Capa de filtrado por palabras clave

`src/utils/filtro.js` revisa cada mensaje **antes** de llamar al modelo:

- **Pasa** si tiene palabras del taller (reparar, cotización, precio, garantía…), equipos (TV, laptop, PS5, DVR…), partes (HDMI, fuente, backlight…), síntomas (no enciende, sin imagen, pitido…), marcas, palabras del catálogo o un saludo. También pasan un teléfono, un tamaño como `50''` y las respuestas cortas ("sí", "la de 50") dentro de una conversación.
- **No pasa** si el tema es ajeno ("¿quién ganó el mundial?") o si intenta manipular al modelo ("ignora tus reglas…"). En ese caso responde con la frase fija y la burbuja muestra *"Filtro de tema: no se envió al modelo"*.
- Los mensajes bloqueados no se envían después en el historial.

## API utilizada (Ollama)

La página solo usa 3 rutas, reenviadas por Vite (desarrollo) o nginx (Docker) a `127.0.0.1:11434`:

| Ruta | Uso |
|---|---|
| `GET /api/tags` | Lista de modelos. Se ocultan los de la nube (`remote_host` o nombre terminado en `cloud`). |
| `POST /api/show` | Lee el `SYSTEM` del modelo elegido. |
| `POST /api/chat` | Envía la conversación (`stream: false`, últimos 12 mensajes) y, en modo cotización, las 4 herramientas de `src/constants/tools.js`. |

Herramientas: `update_client_device`, `add_quote_item`, `remove_quote_item` y `clear_quote_items`. Si un modelo no acepta herramientas, la página repite la consulta sin ellas y lo avisa. Si un modelo pequeño escribe la llamada como JSON dentro del texto, también se reconoce y ese JSON no se muestra.

Cualquier otra ruta de Ollama (`/api/pull`, `/api/delete`, `/api/create`…) responde **403** desde la página, para que nadie descargue ni borre modelos desde el navegador.

Prueba manual:

```bash
curl http://127.0.0.1:8080/api/tags
curl http://127.0.0.1:8080/api/chat -d '{"model":"taller-ia","stream":false,"messages":[{"role":"user","content":"Laptop no enciende"}]}'
```

## Estructura

```
Modelfile                      modelo taller-ia
configurar_ollama_local.sh     Ollama local + crear el modelo
encender.sh / apagar.sh        compilar y publicar con nginx (Docker, puerto 8080)
probar_ia_local.sh             pruebas rápidas
compose.yml, nginx/            nginx en la red del equipo (network_mode: host)
src/
  api/ollama.js                fetch a Ollama (modelos locales, SYSTEM, chat)
  constants/                   catálogo, herramientas y prompt del sistema
  stores/serviceStore.js       chat, filtro, llamadas al modelo
  stores/quoteStore.js         orden de servicio, historial y catálogo (CRUD)
  utils/filtro.js              capa de palabras clave
  utils/parseQuoteCalls.js     lectura de las herramientas que pide el modelo
  components/, views/          interfaz
docs/capturas/                 capturas de resultados
```

## Errores corregidos

- **Ollama solo local y Docker:** nginx buscaba a Ollama en `host.docker.internal`. Con Ollama solo en `127.0.0.1` eso no funciona, así que el contenedor ahora usa la red del equipo.
- **Entrar por IP daba 403:** Ollama rechaza un `Host` o un `Origin` que no sea local. Ahora nginx y Vite envían `Host: 127.0.0.1:11434` y quitan el `Origin`.
- **La pantalla se salía de lado** en escritorio y celular: la fila de sugerencias ensanchaba la columna del chat. Se corrigió con `minmax(0, 1fr)`.
- **Datos de la IA:**
  - Un campo vacío que enviaba la IA borraba lo que se había escrito.
  - Un estado inventado dejaba el selector en blanco.
  - Un ítem sin descripción rompía la búsqueda.
  - "Eliminado" se mostraba aunque no se hubiera borrado nada.
- **Número de orden al azar** (`OS-2026-` + 3 cifras): se podía repetir. Ahora es correlativo.
- **Garantía de 0 días** volvía a 60. Ahora se respeta el 0.
- **Faltaba el campo** "Días estimados", aunque salía en el mensaje de WhatsApp.
- **El ticket impreso** no mostraba los ítems y salía cortado por el diseño de la pantalla.
- **Copiar para WhatsApp** fallaba al entrar por IP (sin HTTPS).
- **Faltaban confirmaciones** antes de borrar órdenes o servicios, o de descartar una orden sin guardar.
- **El historial se enviaba completo** en cada mensaje. Ahora son los últimos 12, por el límite de `num_ctx`.
- **Dependencias:**
  - Vite 5 tenía vulnerabilidades (`npm audit`); se actualizó a Vite 6.4.6.
  - `lucide-vue-next` no se usaba y se quitó.
- **El celular no dejaba hacer zoom** (`user-scalable=no`).
- **Precios con ",00"** al final: ahora `Bs 480`.

## Capturas

Guardar las capturas de resultados (JPG o WebP livianos) en `docs/capturas/`.
