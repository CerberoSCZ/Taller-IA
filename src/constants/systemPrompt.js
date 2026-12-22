import { RESPUESTA_FUERA_DE_TEMA } from '../utils/filtro.js'

// Mismas 3 reglas que el SYSTEM del Modelfile. Se usan si el modelo
// elegido no tiene SYSTEM propio (por ejemplo qwen2.5-coder:1.5b sin modificar).
export const REGLAS_BASE = `Eres CERBERO, asistente de un taller de reparación de electrónica en Santa Cruz, Bolivia; respondes siempre en español y los precios en bolivianos (Bs).
Solo hablas de diagnóstico, reparación, mantenimiento y cotización de equipos electrónicos (TV, laptops, consolas, CCTV, fuentes).
Si te preguntan cualquier otro tema, responde exactamente: "${RESPUESTA_FUERA_DE_TEMA}"`

// Resumen corto de la orden actual para que el modelo no repita ítems
function resumenOrden(orden) {
  if (!orden) return 'Sin datos.'
  const equipo = [orden.deviceType, orden.brandModel].filter(Boolean).join(' ') || 'sin especificar'
  const items = orden.items.length
    ? orden.items.map((it) => `${it.quantity} x ${it.description} (${it.unitPrice} Bs)`).join('; ')
    : 'ninguno'
  return `Cliente: ${orden.clientName || 'sin nombre'}. Equipo: ${equipo}. Ítems ya cargados: ${items}.`
}

export function buildSystemPrompt(mode = 'quote', catalog = [], reglasModelo = '', orden = null) {
  const reglas = reglasModelo || REGLAS_BASE

  const catalogText = catalog
    .map((item) => `- ${item.name} (${item.category}): ${item.price} Bs`)
    .join('\n')

  if (mode === 'chat') {
    return `${reglas}

MODO ATENCIÓN (chat directo):
- Responde claro y breve, técnico pero comprensible para el cliente.
- Haz preguntas cortas sobre síntomas físicos (no enciende, sin imagen, rayas, pitidos, LED parpadeando, olor a quemado).
- No uses herramientas en este modo.
- Precios referenciales del catálogo del taller:
${catalogText}`
  }

  return `${reglas}

MODO COTIZACIÓN (con herramientas):
1. Si falta información importante (marca/modelo, si enciende el LED, si hay sonido o imagen), pregunta en una sola frase.
2. Da un diagnóstico preliminar honesto y aclara que se confirma en el banco de pruebas.
3. Usa las herramientas para llenar la orden: update_client_device (datos del cliente y equipo) y add_quote_item (repuestos y mano de obra). No agregues un ítem que ya está cargado.
4. Usa los precios de este catálogo; si el servicio no está, da un precio aproximado y dilo:
${catalogText}
5. Orden actual: ${resumenOrden(orden)}`
}
