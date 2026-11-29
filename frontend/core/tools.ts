import type { PetTool } from '@/core/types'

/**
 * Tool catalog a Belopet can use (examples for the demo).
 * The backend defines the real list; users only combine these, they never create tools.
 * Any tool with movesMoney: true goes through the Auditor and the user's approval.
 */
export const PET_TOOLS: PetTool[] = [
  { id: 'leer_saldo', name: 'Leer saldo', description: 'Ve cuánto tienes libre y reservado.', movesMoney: false },
  { id: 'leer_movimientos', name: 'Leer movimientos', description: 'Revisa tus ingresos y gastos recientes.', movesMoney: false },
  { id: 'detectar_suscripciones', name: 'Detectar suscripciones', description: 'Encuentra cobros recurrentes, duplicados o sin uso.', movesMoney: false },
  { id: 'enviar_aviso', name: 'Enviarte un aviso', description: 'Te escribe cuando algo merece tu atención.', movesMoney: false },
  { id: 'mover_alcancia', name: 'Mover a una alcancía', description: 'Propone separar plata en una alcancía.', movesMoney: true },
  { id: 'mover_rendimiento', name: 'Mover a rendimiento', description: 'Propone poner plata quieta a rendir.', movesMoney: true },
  { id: 'convertir_moneda', name: 'Convertir moneda', description: 'Propone cambiar entre USDC y tu moneda local.', movesMoney: true },
  { id: 'pagar_servicio', name: 'Pagar un servicio', description: 'Propone pagar un gasto fijo dentro de tu presupuesto.', movesMoney: true },
  { id: 'congelar_cobro', name: 'Congelar un cobro', description: 'Propone congelar un cobro duplicado o raro.', movesMoney: false },
  { id: 'cancelar_suscripcion', name: 'Cancelar una suscripción', description: 'Propone cancelar una suscripción que no usas.', movesMoney: false },
  { id: 'enviar_belotag', name: 'Enviar a un belotag', description: 'Paloma: propone enviar plata a un $belotag. Siempre con tu aprobación.', movesMoney: true },
  { id: 'recordatorio_saldo', name: 'Recordatorio de saldo', description: 'Recordador: te avisa cuando tu saldo baja. Nunca mueve dinero.', movesMoney: false },
  { id: 'programar_pago', name: 'Programar un pago', description: 'Pagos programados: propone un pago para una fecha.', movesMoney: true },
  { id: 'pagar_trabajador', name: 'Pagar a un trabajador', description: 'Pagos programados: propone pagarle a quien trabaja contigo.', movesMoney: true },
]
