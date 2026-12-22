<template>
  <HomeView />
</template>

<script setup>
import HomeView from './views/HomeView.vue'
</script>

<style>
:root {
  color-scheme: dark;
  --bg-base: #0e0d12;
  --glass-bg: #19171f;
  --glass-border: #302c39;
  --glass-input: #131118;
  --surface: #141219;
  --panel: #121016;
  --ticket-bg: #17151c;
  --chip-bg: #1c1a23;
  --toast-bg: #221f2a;
  --line-strong: #4a4556;
  --accent: #ff7a45;
  --on-accent: #1d0c04;
  --accent-glow: rgba(255, 122, 69, 0.28);
  --success: #48d597;
  --warning: #f5c04e;
  --danger: #ff7b81;
  --text-primary: #f3f0f6;
  --text-muted: #a49daf;
  --radius-md: 12px;
  --radius-sm: 8px;
}

:root[data-theme='light'] {
  color-scheme: light;
  --bg-base: #f3f3f6;
  --glass-bg: #ffffff;
  --glass-border: #d9d7e0;
  --glass-input: #ffffff;
  --surface: #ffffff;
  --panel: #ebeaf0;
  --ticket-bg: #ffffff;
  --chip-bg: #f6f5f9;
  --toast-bg: #ffffff;
  --line-strong: #b3afbf;
  --accent: #b83d0f;
  --on-accent: #ffffff;
  --accent-glow: rgba(184, 61, 15, 0.2);
  --success: #0b7a4b;
  --warning: #8a5a00;
  --danger: #b4232f;
  --text-primary: #1c1924;
  --text-muted: #5d5869;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body, #app {
  height: 100%;
  width: 100%;
  overflow: hidden;
  font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: var(--bg-base);
  color: var(--text-primary);
  -webkit-font-smoothing: antialiased;
}

button, input, select, textarea {
  font-family: inherit;
  color: var(--text-primary);
}

@media (max-width: 900px) {
  input, select, textarea {
    font-size: 16px !important;
  }
  button {
    min-height: 44px;
  }
}

/* Imprimir: solo la orden de servicio, en blanco y negro */
@media print {
  html, body, #app {
    height: auto;
    overflow: visible;
    background: #fff;
  }
  body * {
    visibility: hidden;
  }
  .ticket, .ticket * {
    visibility: visible;
    color: #000 !important;
  }
  .ticket {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    background: #fff !important;
    border: 1px solid #000 !important;
  }
  .ticket-actions {
    display: none !important;
  }
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: var(--line-strong);
  border-radius: 999px;
}
</style>
