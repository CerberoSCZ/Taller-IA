<template>
  <div class="quote-wrapper">
    <div class="subtabs">
      <button :class="{ active: activeTab === 'quote' }" @click="activeTab = 'quote'">
        Orden actual
      </button>
      <button :class="{ active: activeTab === 'orders' }" @click="activeTab = 'orders'">
        Historial ({{ quote.orders.length }})
      </button>
      <button :class="{ active: activeTab === 'catalog' }" @click="activeTab = 'catalog'">
        Catálogo ({{ quote.catalog.length }})
      </button>
    </div>

    <div v-if="activeTab === 'quote'" class="quote-panel">
      <div class="panel-header">
        <div>
          <h2>Hoja de Cotización</h2>
          <span class="status-badge">
            {{ quote.status }} ({{ quote.currentId ? 'Guardada' : 'Borrador' }})
          </span>
        </div>
        <div class="header-actions">
          <button class="btn-save" @click="quote.saveCurrentOrder">Guardar</button>
          <button class="btn-danger" @click="newOrder">Nueva</button>
        </div>
      </div>

      <div class="form-grid">
        <label>
          <span>Cliente</span>
          <input v-model="quote.clientName" placeholder="Nombre del cliente" />
        </label>
        <label>
          <span>Teléfono / WhatsApp</span>
          <input v-model="quote.phone" placeholder="Ej: 7XXXXXXX" />
        </label>
        <label>
          <span>Tipo de equipo</span>
          <input v-model="quote.deviceType" placeholder="TV LED, Laptop, Consola..." />
        </label>
        <label>
          <span>Marca / Modelo</span>
          <input v-model="quote.brandModel" placeholder="Ej: Samsung UN50TU7000" />
        </label>
        <label>
          <span>Estado</span>
          <select v-model="quote.status">
            <option v-for="e in ESTADOS" :key="e" :value="e">{{ e }}</option>
          </select>
        </label>
        <label>
          <span>Días estimados</span>
          <input v-model.number="quote.estimatedDays" type="number" min="1" />
        </label>
        <label>
          <span>Garantía (días)</span>
          <input v-model.number="quote.warrantyDays" type="number" min="0" />
        </label>
        <label class="full">
          <span>Síntomas reportados</span>
          <textarea v-model="quote.symptoms" rows="2" placeholder="No enciende, sin imagen, olor a quemado..." />
        </label>
        <label class="full">
          <span>Diagnóstico preliminar</span>
          <textarea v-model="quote.diagnosis" rows="2" placeholder="Posible falla en tiras LED o fuente..." />
        </label>
      </div>

      <div class="items-section">
        <div class="items-header">
          <h3>Repuestos y mano de obra (Bs)</h3>
          <div class="item-add-controls">
            <select v-model="selectedCatalogId" class="small-select" @change="onSelectCatalog">
              <option value="">+ Desde catálogo...</option>
              <option v-for="c in quote.catalog" :key="c.id" :value="c.id">
                {{ c.name }} ({{ c.price }} Bs)
              </option>
            </select>
            <button class="btn-add" @click="addManualItem">+ Manual</button>
          </div>
        </div>

        <div v-if="quote.items.length === 0" class="empty-items">
          Sin ítems. Selecciona del catálogo, habla con CERBERO o agrega uno manual.
        </div>

        <div v-if="quote.items.length > 0" class="item-row item-head">
          <span>Descripción</span>
          <span>Cant.</span>
          <span>Precio Bs</span>
          <span></span>
        </div>

        <div v-for="item in quote.items" :key="item.id" class="item-row">
          <input v-model="item.description" class="item-desc" placeholder="Descripción" />
          <input v-model.number="item.quantity" type="number" min="1" class="item-qty" />
          <input v-model.number="item.unitPrice" type="number" min="0" step="10" class="item-price" />
          <button class="item-del" @click="quote.removeItemById(item.id)" title="Eliminar">✕</button>
        </div>

        <div class="summary-row">
          <span>Descuento (Bs)</span>
          <input v-model.number="quote.discount" type="number" min="0" class="item-price" />
        </div>
      </div>

      <QuotePreview />
    </div>

    <div v-else-if="activeTab === 'orders'" class="quote-panel">
      <div class="panel-header">
        <h2>Historial de Órdenes</h2>
        <button class="btn-secondary" @click="exportOrders">Exportar JSON</button>
      </div>

      <input
        v-model="orderSearch"
        class="search-input"
        placeholder="Buscar por código, cliente, equipo o estado..."
      />

      <div v-if="filteredOrders.length === 0" class="empty-items">
        No hay órdenes guardadas que coincidan.
      </div>

      <div v-for="order in filteredOrders" :key="order.id" class="crud-card">
        <div class="crud-info">
          <strong>{{ order.orderNumber }} · {{ order.clientName || 'Sin cliente' }}</strong>
          <span>
            {{ [order.deviceType, order.brandModel].filter(Boolean).join(' ') || 'Equipo sin especificar' }}
            · {{ order.status }}
            · {{ formatBs(calcOrderTotal(order)) }}
          </span>
        </div>
        <div class="crud-actions">
          <button class="btn-secondary" @click="editOrder(order)">Editar</button>
          <button class="btn-danger" @click="removeOrder(order)">Borrar</button>
        </div>
      </div>
    </div>

    <div v-else class="quote-panel">
      <div class="panel-header">
        <h2>Catálogo de Servicios (Bs)</h2>
        <button class="btn-secondary" @click="restoreCatalog">Restaurar base</button>
      </div>

      <form class="catalog-form" @submit.prevent="submitCatalog">
        <input v-model="catForm.code" placeholder="Código" required />
        <input v-model="catForm.name" placeholder="Nombre del servicio" required />
        <input v-model="catForm.category" placeholder="Categoría" required />
        <input v-model.number="catForm.price" type="number" min="0" step="10" placeholder="Precio Bs" required />
        <button type="submit" class="btn-add">{{ catForm.id ? 'Actualizar' : 'Agregar' }}</button>
        <button v-if="catForm.id" type="button" class="btn-secondary" @click="cancelEditCatalog">Cancelar</button>
      </form>

      <div v-for="c in quote.catalog" :key="c.id" class="crud-card">
        <div class="crud-info">
          <strong>{{ c.code }} · {{ c.name }}</strong>
          <span>{{ c.category }} · {{ formatBs(c.price) }}</span>
        </div>
        <div class="crud-actions">
          <button class="btn-secondary" @click="startEditCatalog(c)">Editar</button>
          <button class="btn-danger" @click="removeCatalog(c)">Borrar</button>
        </div>
      </div>
    </div>

    <div v-if="quote.lastNotice" class="toast">{{ quote.lastNotice }}</div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useQuoteStore, ESTADOS } from '../stores/quoteStore.js'
import { formatBs } from '../utils/formatCurrency.js'
import QuotePreview from './QuotePreview.vue'

const quote = useQuoteStore()
const activeTab = ref('quote')
const selectedCatalogId = ref('')
const orderSearch = ref('')

const catForm = ref({ id: null, code: '', name: '', category: '', price: 0 })

const filteredOrders = computed(() => {
  const q = orderSearch.value.toLowerCase().trim()
  if (!q) return quote.orders
  return quote.orders.filter((o) =>
    `${o.orderNumber} ${o.clientName} ${o.deviceType} ${o.brandModel} ${o.status}`
      .toLowerCase()
      .includes(q)
  )
})

function calcOrderTotal(order) {
  const sub = (order.items || []).reduce(
    (s, it) => s + (Number(it.quantity) || 1) * (Number(it.unitPrice) || 0),
    0
  )
  return Math.max(0, sub - (Number(order.discount) || 0))
}

// "Nueva" descarta lo escrito: se pregunta antes si hay datos
function newOrder() {
  if (quote.hasData() && !confirm('¿Empezar una orden nueva? Lo que no guardaste se perderá.')) return
  quote.resetOrder()
}

function removeOrder(order) {
  if (!confirm(`¿Borrar la orden ${order.orderNumber}? No se puede deshacer.`)) return
  quote.deleteOrder(order.id)
}

function removeCatalog(item) {
  if (!confirm(`¿Borrar "${item.name}" del catálogo?`)) return
  quote.deleteCatalogItem(item.id)
  if (catForm.value.id === item.id) cancelEditCatalog()
}

function restoreCatalog() {
  if (!confirm('¿Restaurar el catálogo base? Se perderán los servicios que agregaste o cambiaste.')) return
  quote.resetCatalog()
}

function addManualItem() {
  quote.addItem({
    description: 'Revisión y mano de obra',
    type: 'mano_obra',
    quantity: 1,
    unitPrice: 100
  })
}

function onSelectCatalog() {
  if (!selectedCatalogId.value) return
  quote.addItemFromCatalog(selectedCatalogId.value)
  selectedCatalogId.value = ''
}

function editOrder(order) {
  const otraOrden = quote.currentId !== order.id
  if (otraOrden && quote.hasData() && !confirm('¿Abrir esta orden? Lo que no guardaste de la actual se perderá.')) return
  quote.loadOrder(order)
  activeTab.value = 'quote'
}

function exportOrders() {
  const blob = new Blob([JSON.stringify(quote.orders, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'cerbero-ordenes.json'
  a.click()
  URL.revokeObjectURL(url)
}

function startEditCatalog(item) {
  catForm.value = { ...item }
}

function cancelEditCatalog() {
  catForm.value = { id: null, code: '', name: '', category: '', price: 0 }
}

function submitCatalog() {
  // Solo se limpia el formulario si se guardó bien
  if (quote.saveCatalogItem({ ...catForm.value })) cancelEditCatalog()
}
</script>

<style scoped>
.quote-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}
.subtabs {
  display: flex;
  gap: 6px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--glass-border);
  background: var(--surface);
}
.subtabs button {
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-muted);
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}
.subtabs button.active {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
  border-color: color-mix(in srgb, var(--accent) 35%, transparent);
  color: var(--accent);
}
.quote-panel {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.panel-header h2 {
  font-size: 1.05rem;
}
.header-actions {
  display: flex;
  gap: 6px;
}
.status-badge {
  display: inline-block;
  margin-top: 2px;
  font-size: 0.72rem;
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--warning) 15%, transparent);
  border: 1px solid color-mix(in srgb, var(--warning) 35%, transparent);
  color: var(--warning);
}
.btn-save {
  background: color-mix(in srgb, var(--success) 18%, transparent);
  border: 1px solid color-mix(in srgb, var(--success) 45%, transparent);
  color: var(--success);
  border-radius: var(--radius-sm);
  padding: 6px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
.btn-secondary {
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 0.8rem;
  cursor: pointer;
}
.btn-danger {
  background: color-mix(in srgb, var(--danger) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--danger) 35%, transparent);
  color: var(--danger);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 0.8rem;
  cursor: pointer;
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.form-grid label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.78rem;
  color: var(--text-muted);
}
.form-grid label.full {
  grid-column: 1 / -1;
}
.form-grid input,
.form-grid select,
.form-grid textarea,
.item-row input,
.summary-row input,
.small-select,
.search-input,
.catalog-form input {
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 8px 10px;
  outline: none;
}
.small-select {
  max-width: 175px;
  font-size: 0.8rem;
  padding: 6px 8px;
}
.items-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.items-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.items-header h3 {
  font-size: 0.9rem;
}
.item-add-controls {
  display: flex;
  gap: 6px;
}
.btn-add {
  background: color-mix(in srgb, var(--accent) 15%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  color: var(--accent);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
.empty-items {
  font-size: 0.84rem;
  color: var(--text-muted);
  padding: 12px;
  border: 1px dashed var(--glass-border);
  border-radius: var(--radius-sm);
  text-align: center;
}
.item-row {
  display: grid;
  grid-template-columns: 1fr 64px 92px 36px;
  gap: 6px;
  align-items: center;
}
.item-head span {
  font-size: 0.72rem;
  color: var(--text-muted);
}
.item-del {
  background: transparent;
  border: 1px solid var(--glass-border);
  color: var(--danger);
  border-radius: var(--radius-sm);
  height: 36px;
  cursor: pointer;
}
.summary-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
  font-size: 0.86rem;
  color: var(--text-muted);
}
.summary-row .item-price {
  width: 110px;
}
.search-input {
  width: 100%;
}
.catalog-form {
  display: grid;
  grid-template-columns: 84px 1fr 110px 92px auto auto;
  gap: 6px;
}
.crud-card {
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.crud-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.crud-info strong {
  font-size: 0.9rem;
}
.crud-info span {
  font-size: 0.78rem;
  color: var(--text-muted);
}
.crud-actions {
  display: flex;
  gap: 6px;
}
.toast {
  position: absolute;
  bottom: 14px;
  right: 14px;
  background: var(--toast-bg);
  border: 1px solid var(--accent);
  color: var(--text-primary);
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  font-size: 0.82rem;
}
@media (max-width: 900px) {
  .catalog-form {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
