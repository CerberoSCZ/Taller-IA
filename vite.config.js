import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Solo se reenvían a Ollama las 3 rutas que usa la página.
// Así nadie puede descargar ni borrar modelos (/api/pull, /api/delete) desde el navegador.
const OLLAMA = 'http://127.0.0.1:11434'

function rutaOllama() {
  return {
    target: OLLAMA,
    changeOrigin: true, // Host = 127.0.0.1:11434 (Ollama rechaza otros Host)
    configure(proxy) {
      // Ollama rechaza (403) un Origin que no sea localhost, por ejemplo al abrir por IP
      proxy.on('proxyReq', (req) => req.removeHeader('origin'))
    }
  }
}

export default defineConfig({
  plugins: [vue()],
  server: {
    host: '0.0.0.0', // para entrar también por la IP de la VM
    port: 5173,
    proxy: {
      '/api/tags': rutaOllama(),
      '/api/show': rutaOllama(),
      '/api/chat': rutaOllama()
    }
  }
})
