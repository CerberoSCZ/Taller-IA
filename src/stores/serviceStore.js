import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { listOllamaModels, sendOllamaChat, getModelSystem, MODELO_TALLER } from '../api/ollama.js'
import { buildSystemPrompt } from '../constants/systemPrompt.js'
import { QUOTE_TOOLS } from '../constants/tools.js'
import { extractToolCalls } from '../utils/parseQuoteCalls.js'
import { revisarMensaje, RESPUESTA_FUERA_DE_TEMA } from '../utils/filtro.js'
import { useQuoteStore } from './quoteStore.js'

// Cuántos mensajes anteriores se envían al modelo (num_ctx es 4096)
const MAX_HISTORIAL = 12

const BIENVENIDA = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hola, soy CERBERO. Describe el equipo y los síntomas (marca, modelo, si enciende el LED, si hay sonido o imagen) y te ayudo con el diagnóstico preliminar y la cotización en Bs.',
  actions: []
}

export const useServiceStore = defineStore('service', () => {
  const models = ref([])
  const selectedModel = ref('')
  const modelSystem = ref('')
  const mode = ref('quote')
  const isLoading = ref(false)
  const connectionError = ref('')
  const messages = ref([{ ...BIENVENIDA }])
  // Modelos que ya respondieron "does not support tools" (no se vuelve a intentar)
  const sinHerramientas = new Set()

  // Al cambiar de modelo se lee su SYSTEM (el del Modelfile)
  watch(selectedModel, async (nuevo) => {
    modelSystem.value = nuevo ? await getModelSystem(nuevo) : ''
  })

  async function fetchModels() {
    connectionError.value = ''
    try {
      const list = await listOllamaModels()
      models.value = list
      if (list.length === 0) {
        connectionError.value = 'Ollama responde, pero no hay modelos locales. Ejecuta: bash configurar_ollama_local.sh'
        selectedModel.value = ''
        return
      }
      // Se prefiere el modelo del proyecto (Ollama lo lista como "taller-ia:latest")
      if (!list.includes(selectedModel.value)) {
        const delTaller = list.find((n) => n === MODELO_TALLER || n === `${MODELO_TALLER}:latest`)
        selectedModel.value = delTaller || list[0]
      }
    } catch (err) {
      connectionError.value = 'No se pudo conectar con Ollama. Revisa que el servicio esté encendido (systemctl status ollama).'
      console.error(err)
    }
  }

  function clearChat() {
    messages.value = [{ ...BIENVENIDA }]
  }

  function agregarRespuesta(content, actions = [], extra = {}) {
    messages.value.push({
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      content,
      actions,
      ...extra
    })
  }

  async function sendMessage(text) {
    const trimmed = String(text || '').trim()
    if (!trimmed || isLoading.value) return

    const quoteStore = useQuoteStore()
    const hayConversacion = messages.value.some((m) => m.role === 'user')

    const mensajeUsuario = { id: `u-${Date.now()}`, role: 'user', content: trimmed }
    messages.value.push(mensajeUsuario)

    // 1) Capa de palabras clave: lo ajeno al taller no llega al modelo
    const revision = revisarMensaje(trimmed, quoteStore.catalog, hayConversacion)
    if (!revision.permitido) {
      // La pregunta bloqueada y su respuesta no se envían después al modelo
      messages.value[messages.value.length - 1].filtrado = revision.motivo
      agregarRespuesta(RESPUESTA_FUERA_DE_TEMA, [], { filtrado: revision.motivo })
      return
    }

    if (!selectedModel.value) {
      messages.value[messages.value.length - 1].error = true
      agregarRespuesta('Primero selecciona un modelo local de Ollama en el selector superior.', [], { error: true })
      return
    }

    isLoading.value = true

    try {
      // 2) Historial: sin la bienvenida ni las respuestas del filtro, y solo los últimos mensajes
      const previos = messages.value.filter((m) => m.id !== 'welcome' && !m.filtrado && !m.error)
      const recientes = previos.slice(-MAX_HISTORIAL)

      const history = [
        {
          role: 'system',
          content: buildSystemPrompt(mode.value, quoteStore.catalog, modelSystem.value, {
            clientName: quoteStore.clientName,
            deviceType: quoteStore.deviceType,
            brandModel: quoteStore.brandModel,
            items: quoteStore.items
          })
        },
        ...recientes.map((m) => ({ role: m.role, content: m.content }))
      ]

      let usarHerramientas = mode.value === 'quote' && !sinHerramientas.has(selectedModel.value)
      let data

      try {
        data = await sendOllamaChat({
          model: selectedModel.value,
          messages: history,
          tools: usarHerramientas ? QUOTE_TOOLS : []
        })
      } catch (err) {
        // Si el modelo no acepta herramientas, se repite sin ellas
        if (!err.sinHerramientas) throw err
        sinHerramientas.add(selectedModel.value)
        usarHerramientas = false
        data = await sendOllamaChat({ model: selectedModel.value, messages: history })
      }

      const assistantMsg = data.message || {}
      const actions = []
      let content = (assistantMsg.content || '').trim()

      if (mode.value === 'quote') {
        const { calls, cleanContent } = extractToolCalls(assistantMsg)
        content = cleanContent
        for (const call of calls) {
          const result = quoteStore.applyToolCall(call)
          if (result) actions.push(result)
        }
        if (!usarHerramientas) {
          actions.push('Este modelo no usa herramientas: llena la orden a mano')
        }
      }

      if (!content) {
        content = actions.length > 0
          ? 'Actualicé la orden de servicio. ¿Quieres agregar otro síntoma o confirmar el equipo?'
          : 'No recibí respuesta de texto del modelo.'
      }

      agregarRespuesta(content, actions)
    } catch (err) {
      console.error(err)
      agregarRespuesta(`Error comunicándose con Ollama: ${err.message}`, [], { error: true })
    } finally {
      isLoading.value = false
    }
  }

  return {
    models,
    selectedModel,
    modelSystem,
    mode,
    isLoading,
    connectionError,
    messages,
    fetchModels,
    clearChat,
    sendMessage
  }
})
