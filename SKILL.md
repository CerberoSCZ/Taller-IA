---
name: taller-ia
description: Reglas para modificar el proyecto CERBERO (Vue 3 + Pinia + Ollama local) sin romper el filtro, el modelo ni el CRUD.
---

# CERBERO — guía para modificar el proyecto

## Qué es
Página Vue 3 (Vite + Pinia) para un taller de electrónica en Bolivia: chat con IA local (Ollama, modelo `taller-ia`) que llena una orden de servicio mediante herramientas, más el CRUD de órdenes y del catálogo de servicios, guardados en `localStorage`. Precios en Bs.

## Reglas
1. Todo el texto visible y los comentarios van **en español**.
2. Nivel de clase: `ref`, `computed`, `v-model`, `v-for`, `fetch`. No agregar librerías nuevas sin necesidad.
3. **Solo modelos locales.** No quitar el filtro de modelos de la nube en `src/api/ollama.js` ni usar otra URL que no sea `/api/...` (127.0.0.1:11434).
4. El modelo se llama `taller-ia` y se crea con `bash configurar_ollama_local.sh`. Sus parámetros van en el `Modelfile`, no en el `fetch`.
5. Todo mensaje pasa por `revisarMensaje()` (`src/utils/filtro.js`) antes de llamar al modelo. Para aceptar un tema nuevo, agregar palabras a las listas de ese archivo; no saltarse el filtro.
6. Para agregar una herramienta:
   - definirla en `src/constants/tools.js`;
   - aplicarla en `applyToolCall()` de `src/stores/quoteStore.js`;
   - agregar su nombre a `NOMBRES_VALIDOS` en `src/utils/parseQuoteCalls.js`.
7. Si se agrega una ruta de Ollama, habilitarla en dos lugares: `vite.config.js` y `nginx/taller-ia.conf`. Por defecto solo `tags`, `show` y `chat`.
8. Las cantidades en Bs se muestran con `formatBs()` (sin ",00").

## Cómo verificar
```bash
npm run build                 # debe compilar sin errores
npm run dev                   # http://localhost:5173, consola del navegador sin errores
bash encender.sh && bash probar_ia_local.sh
```
Probar también:
- un mensaje fuera de tema ("¿quién ganó el mundial?") debe recibir la frase fija;
- "TV Samsung 50'' sin imagen" debe llenar la orden.
