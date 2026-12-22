<template>
  <div class="model-select">
    <select
      v-model="serviceStore.selectedModel"
      class="glass-select"
      :disabled="serviceStore.models.length === 0"
      title="Modelo local de Ollama"
    >
      <option v-if="serviceStore.models.length === 0" value="">
        Sin modelos Ollama
      </option>
      <option v-for="m in serviceStore.models" :key="m" :value="m">
        {{ m }}
      </option>
    </select>
    <button class="icon-btn" @click="serviceStore.fetchModels" title="Recargar modelos">
      ↻
    </button>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useServiceStore } from '../stores/serviceStore.js'

const serviceStore = useServiceStore()
onMounted(() => serviceStore.fetchModels())
</script>

<style scoped>
.model-select {
  display: flex;
  gap: 6px;
  align-items: center;
}
.glass-select {
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 0.85rem;
  max-width: 210px;
  outline: none;
}
.glass-select:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-glow);
}
.icon-btn {
  background: var(--glass-input);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  cursor: pointer;
}
.icon-btn:hover {
  border-color: var(--accent);
}
</style>
