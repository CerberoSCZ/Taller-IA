<template>
  <div class="chat-input-wrap">
    <div class="quick-chips">
      <button
        v-for="(s, idx) in QUICK_SYMPTOMS"
        :key="idx"
        class="chip-btn"
        :disabled="serviceStore.isLoading"
        @click="sendQuick(s)"
      >
        {{ s }}
      </button>
    </div>

    <form class="input-bar" @submit.prevent="submit">
      <textarea
        ref="campo"
        v-model="draft"
        rows="1"
        placeholder="Describe el equipo y síntoma (ej: TV Samsung 50'' sin imagen, solo sonido)..."
        @keydown.enter.exact.prevent="submit"
      ></textarea>
      <button type="submit" class="send-btn" :disabled="serviceStore.isLoading || !draft.trim()">
        Enviar
      </button>
    </form>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useServiceStore } from '../stores/serviceStore.js'
import { QUICK_SYMPTOMS } from '../constants/catalog.js'

const serviceStore = useServiceStore()
const draft = ref('')
const campo = ref(null)

// Vuelve a poner el cursor en el cuadro de texto
async function enfocar() {
  await nextTick()
  if (campo.value) campo.value.focus()
}

async function submit() {
  // No se envía mientras el modelo responde (el texto se queda escrito)
  if (!draft.value.trim() || serviceStore.isLoading) return
  const texto = draft.value
  draft.value = ''
  enfocar()
  await serviceStore.sendMessage(texto)
  enfocar()
}

async function sendQuick(text) {
  await serviceStore.sendMessage(text)
  enfocar()
}
</script>

<style scoped>
.chat-input-wrap {
  padding: 12px 16px 16px;
  border-top: 1px solid var(--glass-border);
  background: var(--surface);
}
.quick-chips {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 8px;
}
.chip-btn {
  white-space: nowrap;
  background: var(--chip-bg);
  border: 1px solid var(--glass-border);
  color: var(--text-muted);
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 0.78rem;
  cursor: pointer;
}
.chip-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.chip-btn:hover:not(:disabled) {
  color: var(--text-primary);
  border-color: var(--accent);
}
.input-bar {
  display: flex;
  gap: 8px;
  align-items: flex-end;
}
textarea {
  flex: 1;
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  resize: none;
  outline: none;
  min-height: 44px;
  max-height: 120px;
}
textarea:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-glow);
}
.send-btn {
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
  border: none;
  border-radius: var(--radius-md);
  padding: 0 18px;
  height: 44px;
  cursor: pointer;
}
.send-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
