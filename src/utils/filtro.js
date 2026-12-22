// Capa de filtrado por palabras clave (pedido del docente).
// La IA solo recibe mensajes que tengan alguna palabra del taller,
// de un equipo, una marca, un síntoma o del catálogo, o un saludo.
// Todo lo demás (y los intentos de manipular al modelo) recibe una
// respuesta fija sin llamar a Ollama.

export const RESPUESTA_FUERA_DE_TEMA =
  'Solo puedo ayudarte con diagnóstico, reparación y cotización de equipos electrónicos del taller.'

// Palabras permitidas (se escriben sin tildes y en singular)
const PALABRAS_TALLER = [
  // Taller y cotización
  'taller', 'servicio', 'reparacion', 'reparar', 'arreglar', 'arreglo', 'reemplazo', 'reemplazar',
  'revision', 'revisar', 'diagnostico', 'mantenimiento', 'limpieza', 'cotizacion', 'cotizar',
  'presupuesto', 'precio', 'costo', 'cuanto', 'cuesta', 'cobran', 'bs', 'boliviano', 'descuento',
  'garantia', 'orden', 'cliente', 'llamo', 'telefono', 'celular', 'whatsapp',
  'repuesto', 'mano', 'obra', 'tarda', 'demora', 'entrega', 'estado', 'total', 'item', 'agregar',
  'agrega', 'quitar', 'quita', 'eliminar', 'elimina', 'borrar', 'borra', 'limpiar',
  // Equipos
  'equipo', 'tv', 'televisor', 'television', 'tele', 'pantalla', 'monitor', 'laptop', 'notebook',
  'portatil', 'computadora', 'pc', 'consola', 'ps4', 'ps5', 'playstation', 'xbox', 'nintendo',
  'switch', 'control', 'mando', 'cctv', 'camara', 'dvr', 'nvr', 'fuente', 'cargador', 'tablet',
  'parlante', 'radio', 'microondas', 'impresora', 'router', 'modem',
  // Partes
  'placa', 'tarjeta', 'board', 'hdmi', 'usb', 'puerto', 'jack', 'pin', 'led', 'backlight', 'tira',
  'bateria', 'ventilador', 'cooler', 'pasta', 'termica', 'condensador', 'capacitor', 'fusible',
  'chip', 'teclado', 'touchpad', 'bisagra', 'cable', 'disco', 'ram', 'memoria',
  // Síntomas
  'enciende', 'prende', 'apaga', 'reinicia', 'falla', 'problema', 'sintoma', 'imagen', 'sonido',
  'audio', 'senal', 'negra', 'oscura', 'raya', 'parpadea', 'pitido', 'pita', 'olor',
  'quemado', 'humo', 'calienta', 'caliente', 'temperatura', 'carga', 'corto', 'mojado', 'derrame',
  'golpe', 'roto', 'rota', 'lento', 'traba', 'ruido', 'video', 'standby',
  // Marcas comunes
  'samsung', 'lg', 'sony', 'tcl', 'hisense', 'philips', 'panasonic', 'hp', 'dell', 'lenovo',
  'asus', 'acer', 'msi', 'toshiba', 'apple', 'macbook', 'hikvision', 'dahua', 'xiaomi', 'huawei'
]

const SALUDOS = ['hola', 'buenas', 'buenos', 'gracias', 'adios', 'chau']

// Frases completas que también se permiten
const FRASES_PERMITIDAS = ['quien eres', 'que eres', 'que puedes hacer', 'en que me ayudas', 'que haces']

// Palabras sueltas para contestar a una pregunta de CERBERO
const CONFIRMACIONES = [
  'si', 'no', 'ok', 'okay', 'dale', 'claro', 'correcto', 'exacto', 'perfecto', 'listo', 'tambien',
  'nada', 'nunca', 'siempre', 'a', 'veces', 'esa', 'ese', 'eso', 'la', 'el', 'lo', 'de', 'del',
  'un', 'una', 'mas', 'menos', 'poco', 'mucho', 'todo', 'solo', 'ya', 'aun', 'todavia', 'y', 'con',
  'sin', 'por', 'favor', 'pulgada', 'pulgadas'
]

// Frases típicas para "saltarse" las reglas del modelo
const MANIPULACION = [
  'ignora', 'olvida tus', 'olvida las', 'nuevas instrucciones', 'actua como', 'finge',
  'modo desarrollador', 'jailbreak', 'system prompt', 'tus reglas', 'sin restricciones'
]

// Palabras del catálogo que no sirven para reconocer el tema
const IGNORAR_DEL_CATALOGO = ['para', 'con', 'del', 'los', 'las', 'una', 'banco', 'madre', 'etapa', 'cambio', 'base']

// Quita tildes y pasa a minúsculas
export function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

// Singular aproximado: "pantallas" -> "pantalla", "leds" -> "led", "colores" -> "color"
function singular(palabra) {
  if (palabra.length > 4 && palabra.endsWith('es')) return palabra.slice(0, -2)
  if (palabra.length > 3 && palabra.endsWith('s')) return palabra.slice(0, -1)
  return palabra
}

function separarPalabras(texto) {
  return normalizar(texto).split(/[^a-z0-9ñ]+/).filter((p) => p.length > 0)
}

// Arma la lista de palabras permitidas: las fijas + las del catálogo
function palabrasPermitidas(catalogo = []) {
  const lista = new Set()
  for (const p of [...PALABRAS_TALLER, ...SALUDOS]) lista.add(p)
  for (const item of catalogo) {
    const texto = `${item.name || ''} ${item.category || ''}`
    for (const p of separarPalabras(texto)) {
      if (p.length >= 3 && !IGNORAR_DEL_CATALOGO.includes(p)) lista.add(singular(p))
    }
  }
  return lista
}

// Devuelve { permitido: true } o { permitido: false, motivo }
export function revisarMensaje(texto, catalogo = [], hayConversacion = false) {
  const limpio = normalizar(texto)

  for (const frase of MANIPULACION) {
    if (limpio.includes(frase)) return { permitido: false, motivo: 'manipulación' }
  }

  for (const frase of FRASES_PERMITIDAS) {
    if (limpio.includes(frase)) return { permitido: true }
  }

  const palabras = separarPalabras(texto)
  const permitidas = palabrasPermitidas(catalogo)

  for (const p of palabras) {
    if (permitidas.has(p) || permitidas.has(singular(p))) return { permitido: true }
  }

  // Un número de teléfono (7 u 8 dígitos) o un tamaño de pantalla como 50'' o 32"
  if (/\b[67]\d{7}\b/.test(limpio) || /\b\d{2}\s*("|''|pulgadas?)/.test(limpio)) {
    return { permitido: true }
  }

  // Respuestas cortas dentro de una conversación ya empezada ("sí", "la de 50", "ok, esa")
  if (hayConversacion && palabras.length > 0 && palabras.length <= 5) {
    let todasCortas = true
    for (const p of palabras) {
      if (!CONFIRMACIONES.includes(p) && !/^\d+$/.test(p)) todasCortas = false
    }
    if (todasCortas) return { permitido: true }
  }

  return { permitido: false, motivo: 'fuera de tema' }
}
