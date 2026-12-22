<template>
  <div ref="container" class="chat-messages">
    <div
      v-for="msg in serviceStore.messages"
      :key="msg.id"
      class="message-row"
      :class="msg.role"
    >
      <div class="bubble" :class="{ filtered: msg.filtrado, failed: msg.error && msg.role === 'assistant' }">
        <div class="role-label">{{ msg.role === 'user' ? 'Cliente / Técnico' : 'CERBERO' }}</div>
        <div class="content">{{ msg.content }}</div>
        <div v-if="msg.filtrado && msg.role === 'assistant'" class="filter-note">
          Filtro de tema: no se envió al modelo ({{ msg.filtrado }})
        </div>
        <div v-if="msg.actions && msg.actions.length" class="actions-list">
          <span v-for="(act, idx) in msg.actions" :key="idx" class="action-chip">
            ✓ {{ act }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="serviceStore.isLoading" class="message-row assistant">
      <div class="bubble loading">Analizando síntomas y actualizando orden...</div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useServiceStore } from '../stores/serviceStore.js'

const serviceStore = useServiceStore()
const container = ref(null)

watch(
  () => [serviceStore.messages.length, serviceStore.isLoading],
  async () => {
    await nextTick()
    if (container.value) {
      container.value.scrollTop = container.value.scrollHeight
    }
  }
)
</script>

<style scoped>
.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.message-row {
  display: flex;
}
.message-row.user {
  justify-content: flex-end;
}
.bubble {
  max-width: 85%;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  backdrop-filter: blur(14px);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.48;
  font-size: 0.94rem;
}
.message-row.user .bubble {
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  border-color: color-mix(in srgb, var(--accent) 35%, transparent);
}
.role-label {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin-bottom: 4px;
}
.actions-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.action-chip {
  font-size: 0.76rem;
  color: var(--success);
  background: color-mix(in srgb, var(--success) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--success) 30%, transparent);
  border-radius: 999px;
  padding: 2px 8px;
}
.bubble.filtered {
  border-color: color-mix(in srgb, var(--warning) 40%, transparent);
}
.bubble.failed {
  border-color: color-mix(in srgb, var(--danger) 45%, transparent);
}
.filter-note {
  margin-top: 6px;
  font-size: 0.74rem;
  color: var(--warning);
}
.loading {
  color: var(--accent);
  font-style: italic;
}
</style>
