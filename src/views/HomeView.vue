<template>
  <div class="layout">
    <header class="topbar">
      <div class="brand">
        <svg class="mark" viewBox="0 0 32 24" aria-hidden="true">
          <path d="M1 4l4 3 4-3v9l-4 5-4-5zM11 2l5 4 5-4v12l-5 8-5-8zM23 4l4 3 4-3v9l-4 5-4-5z" />
        </svg>
        <h1>CERBERO</h1>
        <span class="badge">CRUD · Bs</span>
      </div>

      <div class="controls">
        <div class="mode-switch">
          <button
            :class="{ active: serviceStore.mode === 'quote' }"
            @click="serviceStore.mode = 'quote'"
          >
            Cotización
          </button>
          <button
            :class="{ active: serviceStore.mode === 'chat' }"
            @click="serviceStore.mode = 'chat'"
          >
            Chat Directo
          </button>
        </div>
        <LocalModelSelect />
        <button class="clear-btn" title="Borrar la conversación" @click="limpiarChat">Limpiar chat</button>
        <ThemeSwitch />
      </div>
    </header>

    <div class="mobile-tabs">
      <button :class="{ active: mobileTab === 'chat' }" @click="mobileTab = 'chat'">
        Chat
      </button>
      <button :class="{ active: mobileTab === 'quote' }" @click="mobileTab = 'quote'">
        Orden ({{ quoteStore.items.length }})
      </button>
    </div>

    <main class="workspace">
      <section class="panel chat-pane" :class="{ hiddenMobile: mobileTab !== 'chat' }">
        <div v-if="serviceStore.connectionError" class="conn-banner">
          {{ serviceStore.connectionError }}
        </div>
        <ChatMessages />
        <ChatInput />
      </section>

      <section class="panel quote-pane" :class="{ hiddenMobile: mobileTab !== 'quote' }">
        <QuotePanel />
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useServiceStore } from '../stores/serviceStore.js'
import { useQuoteStore } from '../stores/quoteStore.js'
import ThemeSwitch from '../components/ThemeSwitch.vue'
import LocalModelSelect from '../components/LocalModelSelect.vue'
import ChatMessages from '../components/ChatMessages.vue'
import ChatInput from '../components/ChatInput.vue'
import QuotePanel from '../components/QuotePanel.vue'

const serviceStore = useServiceStore()
const quoteStore = useQuoteStore()
const mobileTab = ref('chat')

function limpiarChat() {
  if (confirm('¿Borrar la conversación? La orden de servicio no se borra.')) serviceStore.clearChat()
}
</script>

<style scoped>
.layout {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: var(--glass-bg);
  border-bottom: 1px solid var(--glass-border);
  backdrop-filter: blur(18px);
  flex-wrap: wrap;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mark {
  width: 30px;
  height: 23px;
  fill: var(--accent);
}
.brand h1 {
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: 0.16em;
}
.badge {
  font-size: 0.72rem;
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--success) 16%, transparent);
  color: var(--success);
  border: 1px solid color-mix(in srgb, var(--success) 35%, transparent);
}
.controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.mode-switch {
  display: flex;
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 2px;
}
.mode-switch button {
  background: transparent;
  border: none;
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 0.82rem;
  color: var(--text-muted);
  cursor: pointer;
}
.mode-switch button.active {
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}
.clear-btn {
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 0.8rem;
  cursor: pointer;
}
.clear-btn:hover {
  border-color: var(--accent);
}
.mobile-tabs {
  display: none;
  background: var(--surface);
  border-bottom: 1px solid var(--glass-border);
}
.mobile-tabs button {
  flex: 1;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 10px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
}
.mobile-tabs button.active {
  color: var(--accent);
  border-bottom-color: var(--accent);
}
.workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  /* minmax(0, 1fr): la fila de sugerencias ya no ensancha la columna del chat */
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}
.panel {
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.chat-pane {
  border-right: 1px solid var(--glass-border);
}
.quote-pane {
  background: var(--panel);
}
.conn-banner {
  background: color-mix(in srgb, var(--danger) 14%, transparent);
  color: var(--danger);
  font-size: 0.82rem;
  padding: 8px 16px;
  border-bottom: 1px solid color-mix(in srgb, var(--danger) 30%, transparent);
}
@media (max-width: 900px) {
  .mobile-tabs {
    display: flex;
  }
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
  .chat-pane {
    border-right: none;
  }
  .hiddenMobile {
    display: none;
  }
}
</style>
