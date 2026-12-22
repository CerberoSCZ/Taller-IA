// Comunicación con Ollama (local). La página habla con /api/...
// y Vite (modo desarrollo) o nginx (Docker) lo reenvían a 127.0.0.1:11434.

// Nombre del modelo creado con el Modelfile del proyecto
export const MODELO_TALLER = 'taller-ia'

// Un modelo de Ollama Cloud trae "remote_host" o termina en "cloud" (ej: gpt-oss:120b-cloud)
function esModeloNube(m) {
  const nombre = String(m.name || '')
  return Boolean(m.remote_host || m.remote_model) || /cloud$/i.test(nombre)
}

// Lista solo los modelos locales
export async function listOllamaModels() {
  const res = await fetch('/api/tags')
  if (!res.ok) throw new Error(`Error al conectar con Ollama (${res.status})`)
  const data = await res.json()
  const locales = []
  for (const m of data.models || []) {
    if (!esModeloNube(m)) locales.push(m.name)
  }
  return locales
}

// Lee el SYSTEM del Modelfile de un modelo (vacío si no tiene)
export async function getModelSystem(model) {
  try {
    const res = await fetch('/api/show', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model })
    })
    if (!res.ok) return ''
    const data = await res.json()
    if (data.system) return data.system.trim()
    // Respaldo: buscar el SYSTEM dentro del texto del Modelfile
    const match = /SYSTEM\s+"""([\s\S]*?)"""/.exec(data.modelfile || '')
    return match ? match[1].trim() : ''
  } catch {
    return ''
  }
}

// Envía la conversación. Los parámetros (temperatura, contexto, etc.)
// salen del Modelfile, por eso aquí no se envía "options".
export async function sendOllamaChat({ model, messages, tools = [] }) {
  const payload = {
    model,
    messages,
    stream: false
  }

  if (tools.length > 0) {
    payload.tools = tools
  }

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })

  if (!res.ok) {
    const errText = await res.text()
    const error = new Error(`Ollama respondió ${res.status}: ${errText}`)
    // Algunos modelos no aceptan herramientas: se avisa para reintentar sin ellas
    error.sinHerramientas = res.status === 400 && /does not support tools/i.test(errText)
    throw error
  }

  return res.json()
}
