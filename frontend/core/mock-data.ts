import { UNDO_WINDOW_MS } from '@/core/config'
import { formatUSDShort } from '@/core/format'
import { PET_TOOLS } from '@/core/tools'
import type {
  Box,
  CustomPet,
  DailyChallenge,
  FxQuote,
  Mission,
  NewCustomPet,
  BoxId,
  MonthlyDebate,
  Movement,
  Pet,
  ProactiveConversion,
  Proposal,
  Referral,
  RuleSet,
  RuleUpdate,
  Settings,
  Status,
  Subscription,
  WorkerPetType,
} from '@/core/types'

/**
 * In-memory mock of the Belopets backend. Every handler mirrors an endpoint
 * from the product guide and returns the same JSON shape, so `lib/api.ts`
 * can switch to real HTTP calls without the UI noticing.
 */

const PAYMENT = { from: 'tu cliente', amount: 500 }

type ProposalState = {
  status: Proposal['status']
  approvedAt: string | null
  movementId: string | null
  appliedAmount: number
}

interface MockDB {
  pets: Pet[]
  customPets: CustomPet[]
  rules: RuleSet
  boxes: Box[]
  subscriptions: Subscription[]
  proposals: Record<string, ProposalState>
  movements: Movement[]
  status: Status
  settings: Settings
  referral: Referral
  dailyChallenge: DailyChallenge
  missions: Mission[]
}

const initialPets = (): Pet[] => [
  {
    type: 'piggie',
    name: 'Piggie',
    job: 'Ahorro y rendimiento',
    description: 'Encuentra plata quieta y te propone ponerla a rendir.',
    can: ['Encuentra plata quieta en tu cuenta', 'Te propone moverla a rendimiento'],
    cannot: ['Nunca mueve dinero sin tu aprobación', 'No envía plata a otras cuentas'],
    maxPerMove: 200,
    mode: 'equilibrado',
    enabled: true,
    locked: false,
    level: 2,
    streakWeeks: 3,
  },
  {
    type: 'spike',
    name: 'Spike',
    job: 'Suscripciones y cobros raros',
    description: 'Vigila cobros duplicados, suscripciones sin uso y gastos raros.',
    can: ['Detecta cobros duplicados o raros', 'Te propone congelar o cancelar'],
    cannot: ['Nunca cancela nada sin tu aprobación', 'No ve tus claves ni datos de acceso'],
    maxPerMove: 200,
    mode: 'equilibrado',
    enabled: true,
    locked: false,
    level: 2,
    streakWeeks: 2,
  },
  {
    type: 'taxie',
    name: 'Taxie',
    job: 'Impuestos de freelancer',
    description: 'Separa el porcentaje de impuestos cada vez que te pagan.',
    can: ['Separa tu % de impuestos al llegar un pago', 'Te muestra cuánto llevas guardado'],
    cannot: ['Nunca mueve dinero sin tu aprobación', 'No paga impuestos ni da asesoría fiscal'],
    maxPerMove: 200,
    mode: 'equilibrado',
    enabled: true,
    locked: false,
    level: 1,
    streakWeeks: 1,
  },
  {
    type: 'pulpi',
    name: 'Pulpi',
    job: 'Contabilidad',
    description: 'Organiza tus movimientos y te hace resúmenes contables.',
    can: ['Organizar tus movimientos', 'Resúmenes contables'],
    cannot: ['Mover dinero'],
    maxPerMove: 0,
    mode: 'cauteloso',
    enabled: true,
    locked: false,
  },
  {
    type: 'auditor',
    name: 'Auditor',
    job: 'Revisa todo antes que tú',
    description: 'Revisa cada propuesta contra tus topes y la explica en simple. Si algo no cuadra, la detiene.',
    can: ['Revisa cada propuesta contra tus topes', 'Escribe la explicación en simple'],
    cannot: ['No mueve dinero', 'No aprueba nada por ti'],
    maxPerMove: 0,
    mode: 'cauteloso',
    enabled: true,
    locked: true,
  },
]

const initialRules = (): RuleSet => ({
  taxie: { percent: 15 },
  piggie: { minFree: 300, maxToYield: 100, mode: 'equilibrado' },
  spike: { duplicates: true, unused: false, unusual: false },
})

/** What past test movements already reserved (kept in sync with pastMovements). */
const PAST_RESERVED = { impuestos: 108, rendimiento: 150 }

const initialBoxes = (): Box[] => [
  { id: 'disponible', name: 'Libre', group: 'disponible', amount: PAYMENT.amount, petType: null },
  { id: 'impuestos', name: 'Impuestos', group: 'reservado', amount: PAST_RESERVED.impuestos, petType: 'taxie', note: 'Estimación' },
  { id: 'rendimiento', name: 'Rindiendo', group: 'reservado', amount: PAST_RESERVED.rendimiento, petType: 'piggie', note: '≈ 4% anual · estimación' },
]

const daysAgo = (days: number, hour: number, minute = 0) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

/** Test payment history so the demo starts with a few weeks of activity. */
const pastMovements = (): Movement[] => [
  {
    id: 'm-past-musica-2',
    actor: 'spike',
    title: 'Música+ mensual · 2º cobro',
    amount: 9.99,
    direction: 'out',
    createdAt: daysAgo(1, 10, 14),
    why: 'Mismo monto dos minutos después. Spike lo marcó como posible duplicado y te propone congelarlo.',
    status: 'done',
  },
  {
    id: 'm-past-musica',
    actor: 'spike',
    title: 'Música+ mensual',
    amount: 9.99,
    direction: 'out',
    createdAt: daysAgo(1, 10, 12),
    why: 'Cobro de tu suscripción del mes.',
    status: 'done',
  },
  {
    id: 'm-past-super',
    actor: 'user',
    title: 'Supermercado Central',
    amount: 42.3,
    direction: 'out',
    createdAt: daysAgo(2, 19, 40),
    why: 'Consumo diario que pagaste tú.',
    status: 'done',
  },
  {
    id: 'm-past-piggie',
    actor: 'piggie',
    title: 'Apartado a ahorro con rendimiento',
    amount: PAST_RESERVED.rendimiento,
    direction: 'internal',
    createdAt: daysAgo(4, 9, 5),
    why: 'Tu regla dice dejar $300 libres. Piggie lo propuso y tú lo aprobaste.',
    status: 'done',
  },
  {
    id: 'm-past-taxie',
    actor: 'taxie',
    title: `Separó $${PAST_RESERVED.impuestos} para impuestos`,
    amount: PAST_RESERVED.impuestos,
    direction: 'internal',
    createdAt: daysAgo(5, 9, 12),
    why: '15% del pago de Estudio Norte. Taxie lo propuso y tú lo aprobaste.',
    status: 'done',
  },
  {
    id: 'm-past-estudio',
    actor: 'belo',
    title: 'Pago de Estudio Norte',
    amount: 720,
    direction: 'in',
    createdAt: daysAgo(5, 9, 10),
    why: 'Depósito de tu cliente. Belo Bot les pasó la tarea a tus pets.',
    status: 'done',
  },
  {
    id: 'm-past-cine',
    actor: 'spike',
    title: 'Cine en casa mensual',
    amount: 7.5,
    direction: 'out',
    createdAt: daysAgo(8, 8, 0),
    why: 'Spike notó que no la usas hace más de 2 meses. Te avisará antes del próximo cobro.',
    status: 'done',
  },
  {
    id: 'm-past-mama',
    actor: 'user',
    title: 'Envío a $mama',
    amount: 120,
    direction: 'out',
    createdAt: daysAgo(9, 13, 30),
    why: 'Lo enviaste tú. Los pets nunca envían dinero a otras cuentas.',
    status: 'done',
  },
  {
    id: 'm-past-spike-dup',
    actor: 'spike',
    title: 'Cobro duplicado de Nube de fotos · Rechazado por ti',
    amount: 2.99,
    direction: 'out',
    createdAt: daysAgo(12, 11, 20),
    why: 'Spike propuso congelarlo, pero preferiste dejarlo pasar.',
    status: 'rejected',
  },
]

const initialSubscriptions = (): Subscription[] => [
  { id: 's-musica', name: 'Música+', amount: 9.99, chargesThisMonth: 2, daysSinceLastUse: 1, duplicateFrozen: false, nextChargeInDays: 12 },
  { id: 's-video', name: 'Cine en casa', amount: 7.5, previousAmount: 5.99, chargesThisMonth: 1, daysSinceLastUse: 74, duplicateFrozen: false, nextChargeInDays: 3 },
  { id: 's-nube', name: 'Nube de fotos', amount: 2.99, chargesThisMonth: 1, daysSinceLastUse: 3, duplicateFrozen: false, nextChargeInDays: 7 },
]

const initialReferral = (): Referral => ({
  code: '$valeria',
  referrerReward: 3,
  referredReward: 5,
  invited: 2,
  earned: 3,
  missions: [
    { id: 'r-m1', title: 'Tu amigo crea su cuenta en Belo', done: true },
    { id: 'r-m2', title: 'Tu amigo completa su primera misión', done: false },
    { id: 'r-m3', title: 'Tu amigo completa una misión más', done: false },
  ],
})

const initialDailyChallenge = (): DailyChallenge => ({
  id: 'd-hoy',
  title: 'Revisa tus suscripciones sin uso',
  xp: 20,
  done: false,
})

const initialMissions = (): Mission[] => [
  { id: 'm-racha', title: 'Entra 3 días seguidos', xp: 30, done: false, pet: 'piggie' },
  { id: 'm-spike', title: 'Congela un cobro duplicado', xp: 40, done: true, pet: 'spike' },
  { id: 'm-taxie', title: 'Separa los impuestos de un pago', xp: 30, done: false, pet: 'taxie' },
]

const pending = (): ProposalState => ({ status: 'pending', approvedAt: null, movementId: null, appliedAmount: 0 })

const createDB = (): MockDB => ({
  pets: initialPets(),
  customPets: [],
  rules: initialRules(),
  boxes: initialBoxes(),
  subscriptions: initialSubscriptions(),
  // Pulpi nunca propone (solo lectura): su estado existe solo para el tipo.
  proposals: { taxie: pending(), piggie: pending(), spike: pending(), pulpi: pending(), 'spike-precio': pending() },
  movements: [
    {
      id: 'm-income',
      actor: 'belo',
      title: 'Pago recibido',
      amount: PAYMENT.amount,
      direction: 'in',
      createdAt: new Date(Date.now() - 2 * 60000).toISOString(),
      why: `Llegó tu pago de ${PAYMENT.from}. Belo Bot les pasó la tarea a tus pets.`,
      status: 'done',
    },
    ...pastMovements(),
  ],
  status: { paused: false },
  settings: { name: 'Valeria', belotag: '$valeria', maxPerDay: 1000, requireApproval: true, streakQuincenas: 3, streakDaysLeft: 4, streakXp: 150, whatsappReports: true, fxAlertEnabled: true, fxAlertThreshold: 17.5, autoDepositRindiendo: false, autoDepositImpuestos: true },
  referral: initialReferral(),
  dailyChallenge: initialDailyChallenge(),
  missions: initialMissions(),
})

let db = createDB()
let idCounter = 0
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${++idCounter}`
const round = (n: number) => Math.round(n * 100) / 100
const box = (id: BoxId) => db.boxes.find((b) => b.id === id)!
const pet = (type: string) => db.pets.find((p) => p.type === type)

class MockApiError extends Error {}

/** Mock rate for "Convertir": 1 USD₮ in local currency. */
export const USDT_TO_LOCAL = { currency: 'MXN', rate: 18.2 } as const

/** Cotización para la alerta de tipo de cambio (misma tasa del demo). */
export const FX_QUOTE: FxQuote = { rate: USDT_TO_LOCAL.rate, currency: USDT_TO_LOCAL.currency }

/**
 * Propuesta proactiva de Pupi: esta semana toca arriendo, suscripciones y
 * mercado. Convierte solo lo necesario para la semana, con tu aprobación.
 * No pasa por /proposals: el mock solo guarda una propuesta por pet.
 */
export const PROACTIVE_CONVERSION: ProactiveConversion = {
  id: 'p-proactive-conversion',
  petType: 'belo',
  kind: 'conversion',
  amount: 100,
  currency: USDT_TO_LOCAL.currency,
  rate: USDT_TO_LOCAL.rate,
  reason: 'Esta semana pagas el arriendo, tus suscripciones y el mercado.',
  fxHint: 'Es buen momento para convertir de dólares a pesos.',
}

function validAmount(amount: unknown, max?: number) {
  const n = round(Number(amount))
  if (!Number.isFinite(n) || n <= 0) throw new MockApiError('Escribe un monto mayor a 0.')
  if (max !== undefined && n > max) throw new MockApiError('No te alcanza el saldo libre para ese monto.')
  return n
}

function buildProposal(type: WorkerPetType): Proposal | null {
  const state = db.proposals[type]
  if (type === 'pulpi') return null // Pulpi es solo lectura: nunca propone.
  const free = box('disponible').amount
  const base = {
    id: `p-${type}`,
    petType: type,
    reviewedByAuditor: true,
    status: state.status,
    approvedAt: state.approvedAt,
  }

  if (type === 'taxie') {
    const { percent } = db.rules.taxie
    const amount = state.status === 'approved' ? state.appliedAmount : round((PAYMENT.amount * percent) / 100)
    const before = state.status === 'approved' ? round(free + amount) : free
    return {
      ...base,
      order: 1,
      title: `Separar ${formatUSDShort(amount)} para impuestos`,
      ruleTitle: `${percent}% de cada pago a impuestos`,
      explanation: `Te pagaron ${formatUSDShort(PAYMENT.amount)}. Tu regla dice ${percent}% para impuestos: separo ${formatUSDShort(amount)}. Es una estimación.`,
      amount,
      auditorBlocked: null,
      effect: { kind: 'move', from: 'disponible', to: 'impuestos', amount },
      before: { label: 'libres', value: before, unit: 'usd' },
      after: [{ label: 'libres', value: round(before - amount), unit: 'usd' }],
      doneTitle: `Separó ${formatUSDShort(amount)} para impuestos`,
      doneWhy: `Taxie separó ${formatUSDShort(amount)} porque tu regla dice ${percent}% de cada pago.`,
    }
  }

  if (type === 'piggie') {
    const { minFree, maxToYield } = db.rules.piggie
    const before = state.status === 'approved' ? round(free + state.appliedAmount) : free
    const amount =
      state.status === 'approved' ? state.appliedAmount : round(Math.max(0, Math.min(maxToYield, before - minFree)))
    const yearly = Math.round(amount * 0.04)
    return {
      ...base,
      order: 2,
      title: `Mover ${formatUSDShort(amount)} a rendimiento`,
      ruleTitle: `Saldo libre mayor a ${formatUSDShort(minFree)} al llegar un pago`,
      explanation: `De los ${formatUSDShort(before)}, ${formatUSDShort(amount)} están quietos a $0. En rendimiento generarían aprox. ${formatUSDShort(yearly)} al año.`,
      amount,
      auditorBlocked: null,
      effect: { kind: 'move', from: 'disponible', to: 'rendimiento', amount },
      before: { label: 'libres', value: before, unit: 'usd' },
      after: [
        { label: 'libres', value: round(before - amount), unit: 'usd' },
        { label: 'rindiendo', value: round(box('rendimiento').amount + (state.status === 'approved' ? 0 : amount)), unit: 'usd' },
      ],
      doneTitle: `Movió ${formatUSDShort(amount)} a rendimiento`,
      doneWhy: `Piggie movió ${formatUSDShort(amount)} porque tu saldo libre pasó de ${formatUSDShort(minFree)} al llegar un pago.`,
    }
  }

  if (!db.rules.spike.duplicates && state.status === 'pending') return null
  const sub = db.subscriptions.find((s) => s.id === 's-musica')!
  return {
    ...base,
    order: 3,
    title: 'Congelar el cobro duplicado',
    ruleTitle: 'Avisarme de cobros duplicados',
    explanation: 'Tu suscripción de música se cobró dos veces este mes. ¿Congelo el duplicado?',
    amount: sub.amount,
    auditorBlocked: null,
    effect: { kind: 'freeze-duplicate', subscriptionId: sub.id },
    before: { label: 'cobros', value: 2, unit: 'cobros' },
    after: [{ label: 'cobro', value: 1, unit: 'cobros' }],
    doneTitle: 'Congeló el cobro duplicado',
    doneWhy: 'Spike congeló el cobro repetido de tu música porque tu regla dice avisarte de cobros duplicados.',
  }
}

/** Spike caza subidas de precio: la suscripción subió y propone congelarla. */
function buildPriceHikeProposal(): Proposal | null {
  const state = db.proposals['spike-precio']
  const sub = db.subscriptions.find((s) => s.id === 's-video')!
  const oldPrice = sub.previousAmount ?? sub.amount
  if (sub.amount <= oldPrice) return null
  const increase = round(sub.amount - oldPrice)
  return {
    id: 'p-spike-precio',
    petType: 'spike',
    order: 4,
    title: `Tu suscripción de ${sub.name} subió de ${formatUSDShort(oldPrice)} a ${formatUSDShort(sub.amount)}`,
    ruleTitle: 'Avisarme de gastos raros',
    explanation: `Spike notó que ${sub.name} pasó de ${formatUSDShort(oldPrice)} a ${formatUSDShort(sub.amount)} al mes (+${formatUSDShort(increase)}). ¿La congelo para que no te cobre el aumento?`,
    amount: sub.amount,
    reviewedByAuditor: true,
    status: state.status,
    approvedAt: state.approvedAt,
    auditorBlocked: null,
    effect: { kind: 'freeze-duplicate', subscriptionId: sub.id },
    before: { label: 'precio mensual', value: sub.amount, unit: 'usd' },
    after: [{ label: 'precio mensual', value: oldPrice, unit: 'usd' }],
    doneTitle: `Congeló el aumento de ${sub.name}`,
    doneWhy: `Spike congeló ${sub.name} para que no te cobre el aumento de ${formatUSDShort(oldPrice)} a ${formatUSDShort(sub.amount)}.`,
  }
}

function buildProposalByKey(key: string): Proposal | null {
  if (key === 'spike-precio') return buildPriceHikeProposal()
  return buildProposal(key as WorkerPetType)
}

function auditorCheck(p: Proposal): string | null {
  if (p.status !== 'pending' || p.effect.kind !== 'move') return null
  const cap = pet(p.petType)?.maxPerMove ?? 0
  if (p.amount <= 0) return 'No hay plata quieta para mover según tu regla.'
  if (p.amount > cap) return `Supera tu tope de ${formatUSDShort(cap)} por movimiento.`
  if (box(p.effect.from).amount < p.amount) return 'No hay saldo libre suficiente.'
  return null
}

function serializeProposals(): Proposal[] {
  return (['taxie', 'piggie', 'spike'] as const)
    .map(buildProposal)
    .concat(buildPriceHikeProposal())
    .filter((p): p is Proposal => p !== null)
    .map((p) => ({ ...p, auditorBlocked: auditorCheck(p) }))
}

function addMovement(m: Omit<Movement, 'id' | 'createdAt'>) {
  const movement: Movement = { ...m, id: nextId('m'), createdAt: new Date().toISOString() }
  db.movements.unshift(movement)
  return movement
}

function findProposal(id: string) {
  const key = id.replace(/^p-/, '')
  if (!(key in db.proposals)) throw new MockApiError('No encontramos esa propuesta.')
  const proposal = buildProposalByKey(key)
  if (!proposal) throw new MockApiError('Esa propuesta ya no está activa.')
  const petType: WorkerPetType = key === 'spike-precio' ? 'spike' : (key as WorkerPetType)
  return { key, petType, proposal: { ...proposal, auditorBlocked: auditorCheck(proposal) } }
}

function applyEffect(p: Proposal, direction: 1 | -1) {
  if (p.effect.kind === 'move') {
    box(p.effect.from).amount = round(box(p.effect.from).amount - direction * p.effect.amount)
    box(p.effect.to).amount = round(box(p.effect.to).amount + direction * p.effect.amount)
  } else {
    const { subscriptionId } = p.effect
    const sub = db.subscriptions.find((s) => s.id === subscriptionId)!
    sub.duplicateFrozen = direction === 1
    sub.chargesThisMonth = direction === 1 ? 1 : 2
  }
}

type Handler = (params: Record<string, string>, body: any) => unknown

const routes: { method: string; pattern: string; handler: Handler }[] = [
  { method: 'GET', pattern: '/pets', handler: () => db.pets },
  {
    method: 'POST',
    pattern: '/pets/:tipo/toggle',
    handler: ({ tipo }) => {
      const p = pet(tipo)
      if (!p) throw new MockApiError('No encontramos ese pet.')
      if (p.locked) throw new MockApiError('El Auditor siempre está activo para protegerte.')
      p.enabled = !p.enabled
      return p
    },
  },
  {
    method: 'PATCH',
    pattern: '/pets/:tipo',
    handler: ({ tipo }, body: { maxPerMove?: number; mode?: Pet['mode'] }) => {
      const p = pet(tipo)
      if (!p) throw new MockApiError('No encontramos ese pet.')
      if (typeof body?.maxPerMove === 'number') p.maxPerMove = Math.max(0, Math.round(body.maxPerMove))
      if (body?.mode) {
        p.mode = body.mode
        if (p.type === 'piggie') db.rules.piggie.mode = body.mode
      }
      return p
    },
  },
  { method: 'GET', pattern: '/tools', handler: () => PET_TOOLS },
  { method: 'GET', pattern: '/custom-pets', handler: () => db.customPets },
  {
    method: 'POST',
    pattern: '/custom-pets',
    handler: (_, body: NewCustomPet) => {
      const name = body?.name?.trim()
      if (!name) throw new MockApiError('Ponle un nombre a tu Belopet.')
      if (!body.tools?.length) throw new MockApiError('Elige al menos una herramienta.')
      const unknown = body.tools.filter((t) => !PET_TOOLS.some((tool) => tool.id === t))
      if (unknown.length) throw new MockApiError('Hay herramientas que no existen.')
      const custom: CustomPet = {
        id: nextId('cp'),
        name,
        job: body.job?.trim() || 'Mi Belopet',
        icon: body.icon,
        tools: body.tools,
        maxPerMove: Math.max(0, Math.round(body.maxPerMove ?? 0)),
        mode: body.mode ?? 'cauteloso',
        enabled: true,
        createdAt: new Date().toISOString(),
      }
      db.customPets.push(custom)
      return custom
    },
  },
  {
    method: 'POST',
    pattern: '/custom-pets/:id/toggle',
    handler: ({ id }) => {
      const c = db.customPets.find((p) => p.id === id)
      if (!c) throw new MockApiError('No encontramos ese pet.')
      c.enabled = !c.enabled
      return c
    },
  },
  {
    method: 'PATCH',
    pattern: '/custom-pets/:id',
    handler: ({ id }, body: Partial<NewCustomPet>) => {
      const c = db.customPets.find((p) => p.id === id)
      if (!c) throw new MockApiError('No encontramos ese pet.')
      if (body?.name !== undefined) {
        const name = body.name.trim()
        if (!name) throw new MockApiError('Ponle un nombre a tu Belopet.')
        c.name = name
      }
      if (body?.tools !== undefined) {
        if (!body.tools.length) throw new MockApiError('Elige al menos una herramienta.')
        if (body.tools.some((t) => !PET_TOOLS.some((tool) => tool.id === t))) throw new MockApiError('Hay herramientas que no existen.')
        c.tools = body.tools
      }
      if (body?.job !== undefined) c.job = body.job.trim() || 'Mi Belopet'
      if (body?.icon) c.icon = body.icon
      if (typeof body?.maxPerMove === 'number') c.maxPerMove = Math.max(0, Math.round(body.maxPerMove))
      if (body?.mode) c.mode = body.mode
      return c
    },
  },
  {
    method: 'DELETE',
    pattern: '/custom-pets/:id',
    handler: ({ id }) => {
      db.customPets = db.customPets.filter((p) => p.id !== id)
      return { ok: true }
    },
  },
  { method: 'GET', pattern: '/rules', handler: () => db.rules },
  {
    method: 'POST',
    pattern: '/rules',
    handler: (_, body: RuleUpdate) => {
      if (!body || !(body.petType in db.rules)) throw new MockApiError('Regla no válida.')
      Object.assign(db.rules[body.petType], body.rules)
      if (body.petType === 'piggie' && body.rules.mode) pet('piggie')!.mode = body.rules.mode
      return db.rules
    },
  },
  { method: 'GET', pattern: '/proposals', handler: () => serializeProposals() },
  {
    method: 'POST',
    pattern: '/proposals/:id/approve',
    handler: ({ id }) => {
      if (db.status.paused) throw new MockApiError('Tus pets están en pausa.')
      const { key, petType, proposal } = findProposal(id)
      if (proposal.status !== 'pending') throw new MockApiError('Esta propuesta ya no está pendiente.')
      if (!pet(petType)?.enabled) throw new MockApiError(`${pet(petType)?.name} está apagado.`)
      if (proposal.auditorBlocked) throw new MockApiError(proposal.auditorBlocked)
      applyEffect(proposal, 1)
      const movement = addMovement({
        actor: petType,
        title: proposal.doneTitle,
        amount: proposal.amount,
        direction: proposal.effect.kind === 'move' ? 'internal' : 'none',
        why: proposal.doneWhy,
        status: 'done',
      })
      db.proposals[key] = {
        status: 'approved',
        approvedAt: new Date().toISOString(),
        movementId: movement.id,
        appliedAmount: proposal.amount,
      }
      return buildProposalByKey(key)
    },
  },
  {
    method: 'POST',
    pattern: '/proposals/:id/reject',
    handler: ({ id }) => {
      const { key, proposal } = findProposal(id)
      if (proposal.status !== 'pending') throw new MockApiError('Esta propuesta ya no está pendiente.')
      db.proposals[key] = { ...pending(), status: 'rejected' }
      addMovement({
        actor: proposal.petType,
        title: `${proposal.title} · Rechazado por ti`,
        amount: proposal.amount,
        direction: 'none',
        why: 'Lo rechazaste, así que no se movió nada.',
        status: 'rejected',
      })
      return buildProposalByKey(key)
    },
  },
  {
    method: 'POST',
    pattern: '/proposals/:id/undo',
    handler: ({ id }) => {
      const { key, proposal } = findProposal(id)
      const state = db.proposals[key]
      if (state.status !== 'approved' || !state.approvedAt) throw new MockApiError('No hay nada que deshacer.')
      if (Date.now() - new Date(state.approvedAt).getTime() > UNDO_WINDOW_MS + 2000) {
        throw new MockApiError('Pasaron más de 30 segundos; ya no se puede deshacer.')
      }
      applyEffect(proposal, -1)
      const movement = db.movements.find((m) => m.id === state.movementId)
      if (movement) {
        movement.status = 'undone'
        movement.why = 'Lo deshiciste a tiempo. Todo volvió a como estaba.'
      }
      db.proposals[key] = pending()
      return buildProposalByKey(key)
    },
  },
  {
    method: 'POST',
    pattern: '/pause-all',
    handler: (_, body: { paused: boolean }) => {
      db.status.paused = Boolean(body?.paused)
      return db.status
    },
  },
  { method: 'GET', pattern: '/status', handler: () => db.status },
  { method: 'GET', pattern: '/movements', handler: () => db.movements },
  { method: 'GET', pattern: '/boxes', handler: () => db.boxes },
  { method: 'GET', pattern: '/subscriptions', handler: () => db.subscriptions },
  { method: 'GET', pattern: '/settings', handler: () => db.settings },
  { method: 'GET', pattern: '/referral', handler: () => db.referral },
  { method: 'GET', pattern: '/fx/quote', handler: () => FX_QUOTE },
  { method: 'GET', pattern: '/daily-challenge', handler: () => db.dailyChallenge },
  {
    method: 'POST',
    pattern: '/daily-challenge/complete',
    handler: () => {
      if (db.dailyChallenge.done) throw new MockApiError('El reto de hoy ya está listo.')
      db.dailyChallenge.done = true
      db.settings.streakXp = (db.settings.streakXp ?? 0) + db.dailyChallenge.xp
      return db.dailyChallenge
    },
  },
  { method: 'GET', pattern: '/missions', handler: () => db.missions },
  {
    method: 'POST',
    pattern: '/missions/:id/complete',
    handler: ({ id }) => {
      const mission = db.missions.find((m) => m.id === id)
      if (!mission) throw new MockApiError('Misión no encontrada.')
      if (mission.done) throw new MockApiError('Esa misión ya está lista.')
      mission.done = true
      db.settings.streakXp = (db.settings.streakXp ?? 0) + mission.xp
      return mission
    },
  },
  {
    method: 'PATCH',
    pattern: '/settings',
    handler: (_, body: Partial<Settings>) => {
      db.settings = { ...db.settings, ...body, belotag: db.settings.belotag }
      return db.settings
    },
  },
  {
    method: 'POST',
    pattern: '/wallet/deposit',
    handler: (_, body: { amount: number }) => {
      const amount = validAmount(body?.amount)
      box('disponible').amount = round(box('disponible').amount + amount)
      return addMovement({
        actor: 'user',
        title: 'Ingreso a tu cuenta',
        amount,
        direction: 'in',
        why: 'Ingresaste dinero. Tus pets lo revisarán y te propondrán qué hacer, sin mover nada sin tu sí.',
        status: 'done',
      })
    },
  },
  {
    method: 'POST',
    pattern: '/wallet/send',
    handler: (_, body: { to: string; amount: number }) => {
      const to = body?.to?.trim()
      if (!to) throw new MockApiError('¿A quién se lo envías? Escribe su $belotag.')
      const amount = validAmount(body?.amount, box('disponible').amount)
      box('disponible').amount = round(box('disponible').amount - amount)
      return addMovement({
        actor: 'user',
        title: `Envío a ${to}`,
        amount,
        direction: 'out',
        why: 'Lo enviaste tú. Los pets nunca envían dinero a otras cuentas.',
        status: 'done',
      })
    },
  },
  {
    method: 'POST',
    pattern: '/wallet/convert',
    handler: (_, body: { amount: number }) => {
      const amount = validAmount(body?.amount, box('disponible').amount)
      const local = round(amount * USDT_TO_LOCAL.rate)
      box('disponible').amount = round(box('disponible').amount - amount)
      return addMovement({
        actor: 'user',
        title: `Convertiste a ${USDT_TO_LOCAL.currency}`,
        amount,
        direction: 'out',
        why: `Cambiaste ${amount} USD₮ por ${local.toLocaleString('es-MX', { minimumFractionDigits: 2 })} ${USDT_TO_LOCAL.currency} (tasa simulada ${USDT_TO_LOCAL.rate}).`,
        status: 'done',
      })
    },
  },
  {
    method: 'POST',
    pattern: '/simulate/income',
    handler: () => {
      const { settings, rules, pets, customPets, referral, dailyChallenge, missions } = db
      db = createDB()
      db.settings = settings
      db.rules = rules
      db.pets = pets
      db.customPets = customPets
      db.referral = referral
      db.dailyChallenge = dailyChallenge
      db.missions = missions
      return { ok: true }
    },
  },
]

function match(pattern: string, path: string) {
  const p = pattern.split('/')
  const s = path.split('?')[0].split('/')
  if (p.length !== s.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(s[i])
    else if (p[i] !== s[i]) return null
  }
  return params
}

const clone = <T,>(value: T): T => structuredClone(value)

export async function mockRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  for (const route of routes) {
    if (route.method !== method) continue
    const params = match(route.pattern, path)
    if (params) return clone(route.handler(params, body)) as T
  }
  throw new MockApiError(`Ruta simulada desconocida: ${method} ${path}`)
}

/** Synchronous snapshot used as SWR fallback so the first render already has data. */
export function mockSnapshot() {
  return clone({
    '/pets': db.pets,
    '/custom-pets': db.customPets,
    '/tools': PET_TOOLS,
    '/rules': db.rules,
    '/proposals': serializeProposals(),
    '/movements': db.movements,
    '/boxes': db.boxes,
    '/subscriptions': db.subscriptions,
    '/status': db.status,
    '/settings': db.settings,
    '/referral': db.referral,
    '/fx/quote': FX_QUOTE,
    '/daily-challenge': db.dailyChallenge,
    '/missions': db.missions,
  })
}

/** The monthly pets debate (mock): the pets discuss November's stats and deliver the report. */
export const MONTHLY_DEBATE: MonthlyDebate = {
  month: 'Noviembre 2026',
  lines: [
    {
      pet: 'piggie',
      text: 'Este mes ahorraste $120. Tu plata quieta ya está rindiendo al 4.50%.',
    },
    {
      pet: 'spike',
      text: 'Gastaste $40 más en suscripciones que el mes pasado. Encontré un duplicado y lo congelé para que lo revises.',
    },
    {
      pet: 'taxie',
      text: 'Aparté el 15% de tus ingresos para impuestos. No te va a agarrar desprevenido.',
    },
    {
      pet: 'pulpi',
      text: 'Llevé tus cuentas al día: cada movimiento quedó clasificado, sin tocar un peso.',
    },
    {
      pet: 'auditor',
      text: 'Revisé todo. Nada se movió sin tu aprobación.',
    },
  ],
  report: {
    spentLess: 400,
    subscriptionsMore: 40,
    // Ingresos de noviembre en el Historial: $500 del pago recibido + $720 de Estudio Norte.
    income: 1220,
    incomeDown: true,
    saved: 120,
  },
}
