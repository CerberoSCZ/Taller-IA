import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { formatBs } from '../utils/formatCurrency.js'
import { SERVICE_CATALOG } from '../constants/catalog.js'

const ORDERS_STORAGE_KEY = 'taller_ia_orders_v1'
const CATALOG_STORAGE_KEY = 'taller_ia_catalog_v1'

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignorar error de cuota
  }
}

// Estados válidos de una orden (los mismos del <select>)
export const ESTADOS = ['Pendiente', 'En revisión', 'Aprobado', 'Listo', 'Entregado']
const TIPOS_ITEM = ['repuesto', 'mano_obra', 'diagnostico']

// Número entero >= mínimo, o el valor por defecto (0 también es válido)
function numero(valor, porDefecto, minimo = 0) {
  const n = Number(valor)
  if (valor === '' || valor === null || valor === undefined || Number.isNaN(n) || n < minimo) return porDefecto
  return n
}

// Texto no vacío, o null
function texto(valor) {
  if (valor === undefined || valor === null) return null
  const t = String(valor).trim()
  return t ? t : null
}

export const useQuoteStore = defineStore('quote', () => {
  const orders = ref(loadStorage(ORDERS_STORAGE_KEY, []))
  const catalog = ref(loadStorage(CATALOG_STORAGE_KEY, SERVICE_CATALOG.map((c) => ({ ...c }))))
  const lastNotice = ref('')

  // Número correlativo: OS-2026-001, OS-2026-002... (antes era al azar y se podía repetir)
  function generateOrderNumber() {
    const anio = new Date().getFullYear()
    const prefijo = `OS-${anio}-`
    let mayor = 0
    for (const o of orders.value) {
      if (String(o.orderNumber).startsWith(prefijo)) {
        const n = Number(String(o.orderNumber).slice(prefijo.length))
        if (n > mayor) mayor = n
      }
    }
    return prefijo + String(mayor + 1).padStart(3, '0')
  }

  const currentId = ref(null)
  const orderNumber = ref(generateOrderNumber())
  const status = ref('Pendiente')
  const clientName = ref('')
  const phone = ref('')
  const deviceType = ref('')
  const brandModel = ref('')
  const symptoms = ref('')
  const diagnosis = ref('')
  const estimatedDays = ref(2)
  const warrantyDays = ref(60)
  const discount = ref(0)
  const items = ref([])

  const subtotal = computed(() =>
    items.value.reduce((acc, it) => acc + numero(it.quantity, 1, 1) * numero(it.unitPrice, 0), 0)
  )

  const total = computed(() => Math.max(0, subtotal.value - numero(discount.value, 0)))

  function notify(msg) {
    lastNotice.value = msg
    setTimeout(() => {
      if (lastNotice.value === msg) lastNotice.value = ''
    }, 2400)
  }

  // Solo cambia lo que el modelo envió con valor (antes un "" de la IA borraba lo escrito)
  function updateClientDevice(payload = {}) {
    if (texto(payload.clientName)) clientName.value = texto(payload.clientName)
    if (texto(payload.phone)) phone.value = texto(payload.phone)
    if (texto(payload.deviceType)) deviceType.value = texto(payload.deviceType)
    if (texto(payload.brandModel)) brandModel.value = texto(payload.brandModel)
    if (texto(payload.symptoms)) symptoms.value = texto(payload.symptoms)
    if (texto(payload.diagnosis)) diagnosis.value = texto(payload.diagnosis)
    if (ESTADOS.includes(payload.status)) status.value = payload.status
    estimatedDays.value = numero(payload.estimatedDays, estimatedDays.value, 1)
    warrantyDays.value = numero(payload.warrantyDays, warrantyDays.value, 0)
  }

  // Devuelve false si el ítem no tiene descripción
  function addItem({ description, type = 'mano_obra', quantity = 1, unitPrice = 0 } = {}) {
    const desc = texto(description)
    if (!desc) return false
    items.value.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: desc,
      type: TIPOS_ITEM.includes(type) ? type : 'mano_obra',
      quantity: numero(quantity, 1, 1),
      unitPrice: numero(unitPrice, 0, 0)
    })
    return true
  }

  function addItemFromCatalog(catalogId) {
    const found = catalog.value.find((c) => c.id === catalogId)
    if (!found) return
    addItem({
      description: found.name,
      type: found.category === 'Diagnóstico' ? 'diagnostico' : 'mano_obra',
      quantity: 1,
      unitPrice: Number(found.price) || 0
    })
  }

  function removeItemById(id) {
    items.value = items.value.filter((it) => it.id !== id)
  }

  // Devuelve la descripción del ítem borrado, o null si no encontró ninguno
  function removeItemByMatch(matchText = '') {
    const query = String(matchText || '').toLowerCase().trim()
    if (!query) return null
    const idx = items.value.findIndex((it) => String(it.description).toLowerCase().includes(query))
    if (idx === -1) return null
    const borrado = items.value[idx].description
    items.value.splice(idx, 1)
    return borrado
  }

  function clearItems() {
    items.value = []
  }

  // ¿Hay algo escrito en la orden?
  function hasData() {
    return Boolean(clientName.value || phone.value || deviceType.value || brandModel.value ||
      symptoms.value || diagnosis.value || items.value.length)
  }

  function resetOrder() {
    currentId.value = null
    orderNumber.value = generateOrderNumber()
    status.value = 'Pendiente'
    clientName.value = ''
    phone.value = ''
    deviceType.value = ''
    brandModel.value = ''
    symptoms.value = ''
    diagnosis.value = ''
    estimatedDays.value = 2
    warrantyDays.value = 60
    discount.value = 0
    items.value = []
    notify('Nueva orden iniciada')
  }

  function saveCurrentOrder() {
    if (!hasData()) {
      notify('La orden está vacía: escribe el cliente, el equipo o un ítem')
      return
    }
    const now = new Date().toISOString()
    const snapshot = {
      id: currentId.value || `ord-${Date.now()}`,
      orderNumber: orderNumber.value,
      status: status.value,
      clientName: clientName.value,
      phone: phone.value,
      deviceType: deviceType.value,
      brandModel: brandModel.value,
      symptoms: symptoms.value,
      diagnosis: diagnosis.value,
      estimatedDays: estimatedDays.value,
      warrantyDays: warrantyDays.value,
      discount: discount.value,
      items: items.value.map((it) => ({ ...it })),
      updatedAt: now
    }

    if (!currentId.value) {
      currentId.value = snapshot.id
      orders.value.unshift(snapshot)
      notify(`Orden ${snapshot.orderNumber} guardada`)
    } else {
      const idx = orders.value.findIndex((o) => o.id === currentId.value)
      if (idx !== -1) orders.value[idx] = snapshot
      else orders.value.unshift(snapshot)
      notify(`Orden ${snapshot.orderNumber} actualizada`)
    }
    saveStorage(ORDERS_STORAGE_KEY, orders.value)
  }

  function loadOrder(order) {
    currentId.value = order.id
    orderNumber.value = order.orderNumber
    status.value = order.status || 'Pendiente'
    clientName.value = order.clientName || ''
    phone.value = order.phone || ''
    deviceType.value = order.deviceType || ''
    brandModel.value = order.brandModel || ''
    symptoms.value = order.symptoms || ''
    diagnosis.value = order.diagnosis || ''
    estimatedDays.value = numero(order.estimatedDays, 2, 1)
    warrantyDays.value = numero(order.warrantyDays, 60, 0)
    discount.value = numero(order.discount, 0)
    items.value = (order.items || []).map((it) => ({ ...it }))
    notify(`Editando ${order.orderNumber}`)
  }

  function deleteOrder(id) {
    const target = orders.value.find((o) => o.id === id)
    orders.value = orders.value.filter((o) => o.id !== id)
    saveStorage(ORDERS_STORAGE_KEY, orders.value)
    if (currentId.value === id) resetOrder()
    if (target) notify(`Orden ${target.orderNumber} eliminada`)
  }

  // Devuelve true si se guardó
  function saveCatalogItem(entry) {
    const datos = {
      code: texto(entry.code),
      name: texto(entry.name),
      category: texto(entry.category),
      price: numero(entry.price, -1, 0)
    }
    if (!datos.code || !datos.name || !datos.category || datos.price < 0) {
      notify('Completa código, nombre, categoría y un precio válido')
      return false
    }
    // El código no se puede repetir
    const repetido = catalog.value.find(
      (c) => c.code.toLowerCase() === datos.code.toLowerCase() && c.id !== entry.id
    )
    if (repetido) {
      notify(`Ya existe un servicio con el código ${datos.code}`)
      return false
    }

    if (entry.id) {
      const idx = catalog.value.findIndex((c) => c.id === entry.id)
      if (idx === -1) return false
      catalog.value[idx] = { id: entry.id, ...datos }
      notify('Servicio actualizado')
    } else {
      catalog.value.push({ id: `c-${Date.now()}`, ...datos })
      notify('Servicio agregado al catálogo')
    }
    saveStorage(CATALOG_STORAGE_KEY, catalog.value)
    return true
  }

  function deleteCatalogItem(id) {
    catalog.value = catalog.value.filter((c) => c.id !== id)
    saveStorage(CATALOG_STORAGE_KEY, catalog.value)
    notify('Servicio eliminado del catálogo')
  }

  function resetCatalog() {
    catalog.value = SERVICE_CATALOG.map((c) => ({ ...c }))
    saveStorage(CATALOG_STORAGE_KEY, catalog.value)
    notify('Catálogo base restaurado')
  }

  function applyToolCall({ name, args }) {
    switch (name) {
      case 'update_client_device':
        updateClientDevice(args)
        return `Datos actualizados (${args.deviceType || brandModel.value || 'orden'})`
      case 'add_quote_item':
        if (!addItem(args)) return null
        return `Agregado: ${texto(args.description)} (${formatBs(numero(args.unitPrice, 0))})`
      case 'remove_quote_item': {
        const borrado = removeItemByMatch(args.descriptionMatch)
        return borrado ? `Eliminado: ${borrado}` : `No encontré un ítem con "${args.descriptionMatch}"`
      }
      case 'clear_quote_items':
        clearItems()
        return 'Ítems de cotización limpiados'
      default:
        return null
    }
  }

  function buildWhatsAppText() {
    const lines = [
      `*CERBERO · ORDEN DE SERVICIO ${orderNumber.value}*`,
      `Estado: ${status.value}`,
      clientName.value ? `Cliente: ${clientName.value}` : null,
      phone.value ? `Teléfono: ${phone.value}` : null,
      deviceType.value || brandModel.value
        ? `Equipo: ${[deviceType.value, brandModel.value].filter(Boolean).join(' - ')}`
        : null,
      symptoms.value ? `Síntomas: ${symptoms.value}` : null,
      diagnosis.value ? `Diagnóstico preliminar: ${diagnosis.value}` : null,
      '',
      '*Detalle de cotización:*'
    ].filter((l) => l !== null)

    if (items.value.length === 0) {
      lines.push('- Pendiente de revisión en banco de pruebas')
    } else {
      items.value.forEach((it) => {
        const lineTotal = numero(it.quantity, 1, 1) * numero(it.unitPrice, 0)
        lines.push(`• ${it.quantity}x ${it.description}: ${formatBs(lineTotal)}`)
      })
    }

    lines.push('')
    if (discount.value > 0) {
      lines.push(`Subtotal: ${formatBs(subtotal.value)}`)
      lines.push(`Descuento: -${formatBs(discount.value)}`)
    }
    lines.push(`*TOTAL ESTIMADO: ${formatBs(total.value)}*`)
    lines.push(`Tiempo estimado: ${estimatedDays.value} día(s) hábil(es)`)
    lines.push(`Garantía: ${warrantyDays.value} días`)
    return lines.join('\n')
  }

  return {
    currentId,
    orderNumber,
    status,
    clientName,
    phone,
    deviceType,
    brandModel,
    symptoms,
    diagnosis,
    estimatedDays,
    warrantyDays,
    discount,
    items,
    orders,
    catalog,
    lastNotice,
    subtotal,
    total,
    hasData,
    updateClientDevice,
    addItem,
    addItemFromCatalog,
    removeItemById,
    removeItemByMatch,
    clearItems,
    resetOrder,
    saveCurrentOrder,
    loadOrder,
    deleteOrder,
    saveCatalogItem,
    deleteCatalogItem,
    resetCatalog,
    applyToolCall,
    buildWhatsAppText
  }
})
