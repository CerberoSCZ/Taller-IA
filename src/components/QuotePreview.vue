<template>
  <div class="ticket">
    <div class="ticket-header">
      <div>
        <h3>Orden de Servicio</h3>
        <span class="order-id">{{ quote.orderNumber }}</span>
      </div>
      <div class="ticket-actions">
        <button class="btn-secondary" @click="copyWhatsApp">
          {{ copied ? '✓ Copiado' : 'WhatsApp' }}
        </button>
        <button class="btn-secondary" @click="printTicket">Imprimir</button>
      </div>
    </div>

    <div class="ticket-meta">
      <p><strong>Cliente:</strong> {{ quote.clientName || 'Sin especificar' }}</p>
      <p v-if="quote.phone"><strong>Teléfono:</strong> {{ quote.phone }}</p>
      <p><strong>Equipo:</strong> {{ [quote.deviceType, quote.brandModel].filter(Boolean).join(' · ') || 'Sin especificar' }}</p>
      <p><strong>Estado:</strong> {{ quote.status }} · <strong>Garantía:</strong> {{ quote.warrantyDays }} días · <strong>Tiempo:</strong> {{ quote.estimatedDays }} día(s)</p>
      <p v-if="quote.symptoms"><strong>Síntomas:</strong> {{ quote.symptoms }}</p>
      <p v-if="quote.diagnosis"><strong>Diagnóstico:</strong> {{ quote.diagnosis }}</p>
    </div>

    <!-- Detalle de ítems (antes el ticket impreso no mostraba qué se cobraba) -->
    <table v-if="quote.items.length > 0" class="ticket-items">
      <tr v-for="it in quote.items" :key="it.id">
        <td>{{ it.quantity }} x {{ it.description }}</td>
        <td class="num">{{ formatBs((Number(it.quantity) || 1) * (Number(it.unitPrice) || 0)) }}</td>
      </tr>
      <tr v-if="quote.discount > 0" class="muted">
        <td>Descuento</td>
        <td class="num">- {{ formatBs(quote.discount) }}</td>
      </tr>
    </table>
    <p v-else class="muted">Pendiente de revisión en banco de pruebas.</p>

    <div class="ticket-total">
      <span>Total estimado</span>
      <strong>{{ formatBs(quote.total) }}</strong>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useQuoteStore } from '../stores/quoteStore.js'
import { formatBs } from '../utils/formatCurrency.js'

const quote = useQuoteStore()
const copied = ref(false)

// navigator.clipboard solo funciona en localhost o HTTPS.
// Si se abre por IP (http://192.168.x.x:8080) se usa el método antiguo.
function copiarAntiguo(text) {
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(area)
  return ok
}

async function copyWhatsApp() {
  const text = quote.buildWhatsAppText()
  let ok = false
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      ok = true
    } catch {
      ok = false
    }
  }
  if (!ok) ok = copiarAntiguo(text)

  if (ok) {
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } else {
    alert(text)
  }
}

function printTicket() {
  window.print()
}
</script>

<style scoped>
.ticket {
  background: var(--ticket-bg);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-md);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ticket-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.order-id {
  font-size: 0.78rem;
  color: var(--accent);
}
.ticket-actions {
  display: flex;
  gap: 6px;
}
.btn-secondary {
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 0.8rem;
  cursor: pointer;
}
.btn-secondary:hover {
  border-color: var(--accent);
}
.ticket-meta p {
  font-size: 0.84rem;
  color: var(--text-muted);
  margin-bottom: 3px;
}
.ticket-items {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}
.ticket-items td {
  padding: 4px 0;
  border-bottom: 1px dotted var(--glass-border);
}
.num {
  text-align: right;
  white-space: nowrap;
  padding-left: 10px;
}
.muted {
  color: var(--text-muted);
  font-size: 0.84rem;
}
.ticket-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--glass-border);
  padding-top: 10px;
  font-size: 1.05rem;
}
.ticket-total strong {
  color: var(--success);
  font-size: 1.2rem;
}
</style>
