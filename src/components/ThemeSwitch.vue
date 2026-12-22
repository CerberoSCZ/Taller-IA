<template>
  <button
    type="button"
    role="switch"
    class="theme-switch"
    :aria-checked="oscuro"
    aria-label="Modo oscuro"
    @click="alternar"
  >
    <span class="track"><span class="thumb"></span></span>
    <span>{{ oscuro ? 'Oscuro' : 'Claro' }}</span>
  </button>
</template>

<script setup>
import { ref } from 'vue'

// El tema inicial lo pone index.html antes de dibujar la página
const oscuro = ref(document.documentElement.dataset.theme !== 'light')

function alternar() {
  oscuro.value = !oscuro.value
  const tema = oscuro.value ? 'dark' : 'light'
  document.documentElement.dataset.theme = tema
  try {
    localStorage.setItem('cerbero_tema', tema)
  } catch {
    // Sin almacenamiento: el cambio vale solo para esta visita
  }
}
</script>

<style scoped>
.theme-switch {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 96px;
  background: transparent;
  border: none;
  font-size: 0.8rem;
  cursor: pointer;
}
.track {
  width: 40px;
  height: 22px;
  padding: 2px;
  border-radius: 999px;
  background: var(--line-strong);
}
.thumb {
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.2s;
}
[aria-checked='true'] .track {
  background: var(--accent);
}
[aria-checked='true'] .thumb {
  transform: translateX(18px);
}
@media (prefers-reduced-motion: reduce) {
  .thumb {
    transition: none;
  }
}
</style>
