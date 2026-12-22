export const QUOTE_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'update_client_device',
      description: 'Registra o actualiza los datos del cliente, equipo, marca/modelo, síntomas y diagnóstico preliminar en la orden de servicio.',
      parameters: {
        type: 'object',
        properties: {
          clientName: { type: 'string', description: 'Nombre del cliente si fue mencionado' },
          phone: { type: 'string', description: 'Teléfono o WhatsApp del cliente' },
          deviceType: { type: 'string', description: 'Tipo de equipo (Ej: TV LED, Laptop, Consola, CCTV, Fuente)' },
          brandModel: { type: 'string', description: 'Marca y modelo del equipo' },
          symptoms: { type: 'string', description: 'Resumen de los síntomas físicos descritos' },
          diagnosis: { type: 'string', description: 'Diagnóstico preliminar técnico' },
          status: { type: 'string', description: 'Estado de la orden (Pendiente, En revisión, Aprobado, Listo, Entregado)' },
          estimatedDays: { type: 'number', description: 'Tiempo estimado de reparación en días hábiles' },
          warrantyDays: { type: 'number', description: 'Días de garantía sugeridos (ej: 30, 60 o 90)' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'add_quote_item',
      description: 'Agrega un ítem de repuesto o mano de obra a la hoja de cotización con precio en bolivianos (Bs).',
      parameters: {
        type: 'object',
        properties: {
          description: { type: 'string', description: 'Descripción clara del repuesto o servicio' },
          type: { type: 'string', enum: ['repuesto', 'mano_obra', 'diagnostico'], description: 'Tipo de ítem' },
          quantity: { type: 'number', description: 'Cantidad (por defecto 1)' },
          unitPrice: { type: 'number', description: 'Precio unitario en bolivianos (Bs)' }
        },
        required: ['description', 'type', 'unitPrice']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'remove_quote_item',
      description: 'Elimina un ítem de la cotización por coincidencia en su descripción.',
      parameters: {
        type: 'object',
        properties: {
          descriptionMatch: { type: 'string', description: 'Texto o palabra clave del ítem a eliminar' }
        },
        required: ['descriptionMatch']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'clear_quote_items',
      description: 'Limpia todos los ítems de la cotización actual para empezar una nueva orden.',
      parameters: { type: 'object', properties: {} }
    }
  }
]
