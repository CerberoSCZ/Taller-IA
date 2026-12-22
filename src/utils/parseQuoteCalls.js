// Lee las llamadas a herramientas que devuelve el modelo.
// 1) Lo normal: message.tool_calls (Ollama con soporte de herramientas).
// 2) Respaldo: modelos pequeños que escriben el JSON en el texto,
//    con o sin bloque ```json.

const NOMBRES_VALIDOS = ['update_client_device', 'add_quote_item', 'remove_quote_item', 'clear_quote_items']

// Convierte un objeto JSON en { name, args } si tiene la forma de una llamada
function aLlamada(obj) {
  if (!obj || typeof obj !== 'object') return null
  const fuente = obj.function && typeof obj.function === 'object' ? obj.function : obj
  const name = fuente.name || fuente.tool
  let args = fuente.arguments || fuente.parameters || fuente.args || {}
  if (typeof args === 'string') {
    try {
      args = JSON.parse(args)
    } catch {
      args = {}
    }
  }
  if (!NOMBRES_VALIDOS.includes(name)) return null
  return { name, args }
}

function agregarDesdeJson(texto, calls) {
  try {
    const parsed = JSON.parse(texto)
    const lista = Array.isArray(parsed) ? parsed : [parsed]
    let encontro = false
    for (const obj of lista) {
      const call = aLlamada(obj)
      if (call) {
        calls.push(call)
        encontro = true
      }
    }
    return encontro
  } catch {
    return false
  }
}

// Devuelve { calls, cleanContent }: cleanContent es el texto sin el JSON
export function extractToolCalls(message = {}) {
  const calls = []
  let cleanContent = typeof message.content === 'string' ? message.content : ''

  if (Array.isArray(message.tool_calls)) {
    for (const tc of message.tool_calls) {
      const call = aLlamada(tc)
      if (call) calls.push(call)
    }
  }

  if (calls.length === 0 && cleanContent) {
    // Bloques ```json ... ```
    const original = cleanContent
    const regex = /```(?:json)?\s*([\s\S]*?)```/g
    let match
    while ((match = regex.exec(original)) !== null) {
      if (agregarDesdeJson(match[1].trim(), calls)) {
        cleanContent = cleanContent.replace(match[0], '')
      }
    }

    // Todo el texto es un JSON suelto
    const recortado = cleanContent.trim()
    if (calls.length === 0 && (recortado.startsWith('{') || recortado.startsWith('['))) {
      if (agregarDesdeJson(recortado, calls)) cleanContent = ''
    }
  }

  return { calls, cleanContent: cleanContent.trim() }
}
