/**
 * Datos mock SOLO para el borrador de UX (/borrador). No tocan la API ni el mock de la app.
 * Las cifras ya vienen calculadas: el borrador solo las muestra.
 */
import type { PetType } from '@/core/types'

export const USER = { name: 'Valeria', handle: '$valeria' }

export const BALANCE = {
  total: 1058,
  libre: 500,
  boxes: [
    { id: 'disponible', label: 'Libre', amount: 500 },
    { id: 'impuestos', label: 'Impuestos', amount: 108 },
    { id: 'rendimiento', label: 'Rindiendo', amount: 150 },
    { id: 'emergencias', label: 'Emergencias', amount: 300 },
  ],
  /** Libre menos lo que ya tiene fecha esta semana. */
  hoyPuedesGastar: 471,
  hoyNota: 'Ya descontamos Spotify ($11.99) y Netflix ($17.49) que se cobran esta semana.',
}

export type Risk = 'bajo' | 'medio' | 'alto'

export interface DraftProposal {
  id: string
  pet: PetType
  title: string
  rule: string
  amount: number
  before: number
  after: number
  risk: Risk
  riskWhy: string
  expiresIn: string
  /** Pasos del agente, en palabras, antes de mostrar la propuesta. */
  steps: string[]
  route?: { from: string; via: string; to: string; rate: string }
}

export const PROPOSALS: DraftProposal[] = [
  {
    id: 'p-taxie',
    pet: 'taxie',
    title: 'Separar $75 para impuestos',
    rule: '15% de cada pago que recibes va a impuestos',
    amount: 75,
    before: 500,
    after: 425,
    risk: 'bajo',
    riskWhy: 'Dentro de tu tope de $200 por movimiento. Queda dinero libre de sobra.',
    expiresIn: '23 h',
    steps: ['Taxie está calculando tus impuestos…', 'El Auditor está revisando la propuesta…'],
  },
  {
    id: 'p-spike-fx',
    pet: 'spike',
    title: 'Convertir para pagar la luz',
    rule: 'Si un cobro en pesos no alcanza, propón convertir lo justo',
    amount: 27.39,
    before: 500,
    after: 472.61,
    risk: 'medio',
    riskWhy: 'La tasa puede cambiar antes de que apruebes. Te mostramos la ruta completa.',
    expiresIn: '2 h',
    steps: ['Spike está buscando la mejor ruta…', 'El Auditor está revisando la propuesta…'],
    route: { from: '27.39 USDC', via: 'USD', to: '500.10 MXN', rate: '1 USD = 18.26 MXN · tasa simulada' },
  },
  {
    id: 'p-piggie',
    pet: 'piggie',
    title: 'Poner $100 a rendir',
    rule: 'Si tu libre pasa de $400, propón poner el excedente a rendir',
    amount: 100,
    before: 500,
    after: 400,
    risk: 'bajo',
    riskWhy: 'Lo puedes retirar cuando quieras. El rendimiento es una estimación.',
    expiresIn: '3 días',
    steps: ['Piggie está mirando tu excedente…', 'El Auditor está revisando la propuesta…'],
  },
]

export interface DraftPet {
  type: PetType
  name: string
  role: string
  does: string[]
  doesNot: string[]
  cap?: number
  mode?: 'Cauteloso' | 'Equilibrado' | 'Intenso'
  enabled: boolean
  tools: { name: string; on: boolean }[]
  log: { when: string; text: string }[]
  card?: { last4: string; limit: number; used: number }
}

export const PETS: DraftPet[] = [
  {
    type: 'taxie',
    name: 'Taxie',
    role: 'Separa tus impuestos',
    does: ['Propone separar un % de cada pago', 'Te avisa antes de cada vencimiento'],
    doesNot: ['Nunca paga impuestos por ti', 'No mueve sin tu aprobación'],
    cap: 200,
    mode: 'Equilibrado',
    enabled: true,
    tools: [
      { name: 'Leer saldo', on: true },
      { name: 'Leer movimientos', on: true },
      { name: 'Proponer apartar a una cajita', on: true },
      { name: 'Pagar a terceros', on: false },
    ],
    log: [
      { when: '24 nov', text: 'Tú subiste el tope de $150 a $200' },
      { when: '20 nov', text: 'Tú activaste "Proponer apartar a una cajita"' },
    ],
  },
  {
    type: 'spike',
    name: 'Spike',
    role: 'Cuida suscripciones y pagos en pesos',
    does: ['Detecta cobros duplicados', 'Propone convertir lo justo para un pago en pesos'],
    doesNot: ['No cancela suscripciones solo', 'No paga más del límite de su tarjeta'],
    cap: 100,
    mode: 'Cauteloso',
    enabled: true,
    tools: [
      { name: 'Leer suscripciones', on: true },
      { name: 'Proponer conversión de moneda', on: true },
      { name: 'Pagar con tarjeta virtual', on: true },
      { name: 'Cancelar suscripciones', on: false },
    ],
    log: [
      { when: '25 nov', text: 'Tú bajaste el límite de la tarjeta a $60 al mes' },
      { when: '22 nov', text: 'Tú activaste "Pagar con tarjeta virtual"' },
    ],
    card: { last4: '4821', limit: 60, used: 29.48 },
  },
  {
    type: 'piggie',
    name: 'Piggie',
    role: 'Ahorra y pone a rendir',
    does: ['Propone poner tu excedente a rendir', 'Te muestra el rendimiento estimado'],
    doesNot: ['No toca tu fondo de emergencias', 'No promete ganancias'],
    cap: 150,
    mode: 'Equilibrado',
    enabled: true,
    tools: [
      { name: 'Leer saldo', on: true },
      { name: 'Proponer poner a rendir', on: true },
      { name: 'Retirar de emergencias', on: false },
    ],
    log: [{ when: '18 nov', text: 'Tú creaste a Piggie' }],
  },
  {
    type: 'pulpi',
    name: 'Pulpi',
    role: 'Te explica tus gastos',
    does: ['Lee tus movimientos', 'Te cuenta en qué se te va la plata'],
    doesNot: ['No mueve dinero nunca: solo lee'],
    enabled: false,
    tools: [{ name: 'Leer movimientos', on: true }],
    log: [{ when: '26 nov', text: 'Tú pausaste a Pulpi' }],
  },
]

export type ReceiptKind = 'hecho' | 'no-hecho' | 'deshecho' | 'rechazado'

export interface Receipt {
  id: string
  pet: PetType | 'user'
  kind: ReceiptKind
  title: string
  amount?: number
  when: string
  why: string
  auditor?: string
}

export const RECEIPTS: Receipt[] = [
  {
    id: 'r1',
    pet: 'taxie',
    kind: 'hecho',
    title: 'Apartó $108 para impuestos',
    amount: -108,
    when: '24 nov, 10:12',
    why: 'Llegó un pago de $720. Tu regla dice 15% a impuestos. Tú aprobaste.',
    auditor: 'Revisado por Auditor: dentro del tope de $200.',
  },
  {
    id: 'r2',
    pet: 'spike',
    kind: 'no-hecho',
    title: 'Decidió no proponer cancelar Disney+',
    when: '24 nov, 09:40',
    why: 'Lo usaste 3 veces esta semana. Cancelar algo que usas no te ayuda.',
  },
  {
    id: 'r3',
    pet: 'piggie',
    kind: 'hecho',
    title: 'Puso $150 a rendir',
    amount: -150,
    when: '23 nov, 18:05',
    why: 'Tu libre pasó de $400. Tú aprobaste. El rendimiento es una estimación.',
    auditor: 'Revisado por Auditor: no toca emergencias.',
  },
  {
    id: 'r4',
    pet: 'piggie',
    kind: 'no-hecho',
    title: 'Decidió no proponer ahorrar hoy',
    when: '22 nov, 08:00',
    why: 'Tienes la renta en 3 días. Mejor que el dinero quede libre.',
  },
  {
    id: 'r5',
    pet: 'spike',
    kind: 'rechazado',
    title: 'Rechazaste convertir $40 a pesos',
    when: '21 nov, 14:22',
    why: 'Tu motivo: "Prefiero esperar a que mejore la tasa".',
  },
  {
    id: 'r6',
    pet: 'user',
    kind: 'hecho',
    title: 'Recibiste un pago',
    amount: 720,
    when: '24 nov, 10:10',
    why: 'Pago de Cliente Estudio Norte.',
  },
]

/** El "debate" de Mi mes: cada pet opina con lo que ya calculó el código. */
export const DEBATE = [
  { who: 'pulpi' as const, text: 'Este mes gastaste $412. Lo más alto fue comida a domicilio: $96.' },
  { who: 'taxie' as const, text: 'Ya separaste $108 para impuestos. Vas al día con tu regla del 15%.' },
  { who: 'piggie' as const, text: 'Tienes $150 rindiendo. Estimado: unos $1.10 al mes.' },
  { who: 'spike' as const, text: 'Pagaste 3 suscripciones. Ninguna duplicada este mes.' },
  { who: 'auditor' as const, text: 'Revisé las 4 propuestas del mes. Ninguna pasó tus topes.' },
]

export const MONTH = { gastado: 412, impuestos: 108, rindiendo: 150, decisiones: 9 }

export const STREAK = { quincenas: 3, badge: 'Decidí a tiempo', level: 2, xp: 210, xpNext: 400 }

export const NOTIFICATIONS = [
  { id: 'n1', text: 'Taxie propone separar $75 para impuestos', action: 'Revisar' },
  { id: 'n2', text: 'Spike: la luz vence en 2 días y te faltan pesos', action: 'Ver ruta' },
  { id: 'n3', text: 'Ganaste la insignia "Decidí a tiempo"', action: 'Ver' },
]

export const UPCOMING = [
  { name: 'Luz (CFE)', when: 'En 2 días', amount: '500.10 MXN' },
  { name: 'Spotify', when: 'Jueves', amount: '$11.99' },
  { name: 'Netflix', when: 'Sábado', amount: '$17.49' },
]
