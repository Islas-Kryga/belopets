import { UNDO_WINDOW_MS } from '@/core/config'
import { formatUSD, formatUSDShort } from '@/core/format'
import { PET_TOOLS } from '@/core/tools'
import type {
  Box,
  ConvertQuote,
  ConvertRoute,
  ParsedRule,
  PermissionChange,
  RuleSimulation,
  SkippedDecision,
  Today,
  CustomPet,
  NewCustomPet,
  BoxId,
  Achievement,
  MonthlyReport,
  AppNotification,
  Fx,
  MemoryFact,
  Mission,
  Missions,
  PetMood,
  Ranking,
  Recommendation,
  WeeklyReport,
  Streak,
  Referral,
  Movement,
  Pet,
  Proposal,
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

const PAYMENT = { from: 'Estudio Nube', amount: 500 }
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Same as the backend: MEXt 4.50%/yr, server caps, proposals expire in 24 h. */
const YIELD_RATE = 0.045
const GLOBAL_CAPS = { perMove: 500, perDay: 1000 }
const PROPOSAL_TTL_MS = 24 * 60 * 60 * 1000
/** Pulpi is read-only: it never proposes, so it has no rule or money tool. */
type ProposingPet = Exclude<WorkerPetType, 'pulpi'>
const RULE_OF: Record<ProposingPet, Proposal['rule']> = { taxie: 'TAX_SPLIT', piggie: 'IDLE_SWEEP', spike: 'DUPLICATE_SUB' }
const TOOL_OF: Record<ProposingPet, string> = { taxie: 'mover_alcancia', piggie: 'mover_rendimiento', spike: 'congelar_cobro' }

type ProposalState = {
  status: Proposal['status']
  approvedAt: string | null
  movementId: string | null
  appliedAmount: number
  updatedAt: string
}

interface MockDB {
  pets: Pet[]
  customPets: CustomPet[]
  rules: RuleSet
  boxes: Box[]
  subscriptions: Subscription[]
  proposals: Record<string, ProposalState>
  /** Simulated local-currency (MXN) balance, apart from the USD boxes. */
  localBalance: number
  movements: Movement[]
  status: Status
  settings: Settings
  createdAt: string
  referral: Referral
}

const initialPets = (): Pet[] => [
  {
    type: 'piggie',
    name: 'Piggie',
    job: 'Ahorro y rendimiento',
    description: 'Llena tu fondo de emergencias y pone a rendir la plata quieta.',
    can: ['Llena tu fondo de emergencias primero', 'Te propone mover plata quieta a rendimiento'],
    cannot: ['Nunca mueve dinero sin tu aprobación', 'No envía plata a otras cuentas'],
    maxPerMove: 100,
    dailyCap: 200,
    tools: ['leer_saldo', 'mover_alcancia', 'mover_rendimiento'],
    mode: 'equilibrado',
    enabled: true,
    locked: false,
    level: 2,
    streakWeeks: 3,
  },
  {
    type: 'spike',
    name: 'Spike',
    job: 'Suscripciones y pagos fijos',
    description: 'Vigila cobros duplicados, suscripciones sin uso y tus pagos fijos.',
    can: ['Detecta cobros duplicados o sin uso', 'Te propone pagar tus gastos fijos a tiempo'],
    cannot: ['Nunca cancela ni paga nada sin tu aprobación', 'No ve tus claves ni datos de acceso'],
    maxPerMove: 400,
    dailyCap: 400,
    tools: ['leer_movimientos', 'detectar_suscripciones', 'congelar_cobro', 'cancelar_suscripcion', 'pagar_servicio', 'convertir_moneda'],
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
    can: ['Separa tu % de impuestos al llegar un pago', 'Te muestra cuánto llevas guardado (estimación)'],
    cannot: ['Nunca mueve dinero sin tu aprobación', 'No paga impuestos ni da asesoría fiscal'],
    maxPerMove: 200,
    dailyCap: 300,
    tools: ['leer_saldo', 'mover_alcancia'],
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
    dailyCap: 0,
    tools: ['leer_movimientos'],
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
    dailyCap: 0,
    tools: ['leer_saldo', 'leer_movimientos'],
    mode: 'cauteloso',
    enabled: true,
    locked: true,
  },
]

const initialRules = (): RuleSet => ({
  taxie: { percent: 15 },
  piggie: { minFree: 300, maxToYield: 100, mode: 'equilibrado', emergencyGoal: 300 },
  spike: { duplicates: true, unused: false, unusual: false },
})

/** What past test movements already reserved (kept in sync with pastMovements). */
const PAST_RESERVED = { impuestos: 108, rendimiento: 150, emergencias: 300 }

const initialBoxes = (): Box[] => [
  { id: 'disponible', name: 'Libre', group: 'disponible', amount: PAYMENT.amount, petType: null },
  { id: 'impuestos', name: 'Impuestos', group: 'reservado', amount: PAST_RESERVED.impuestos, petType: 'taxie', note: 'Estimación', goal: 150 },
  { id: 'rendimiento', name: 'Rindiendo', group: 'reservado', amount: PAST_RESERVED.rendimiento, petType: 'piggie', note: 'MEXt 4.50% anual · saldo simulado', goal: 300 },
  { id: 'emergencias', name: 'Emergencias', group: 'reservado', amount: PAST_RESERVED.emergencias, petType: 'piggie', note: 'Para imprevistos', goal: 300 },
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
    amount: 64.52,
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
    id: 'm-past-arriendo',
    actor: 'user',
    title: 'Arriendo de noviembre',
    amount: 250,
    direction: 'out',
    createdAt: daysAgo(7, 8, 0),
    why: 'Pago fijo del mes que hiciste tú.',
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
  { id: 's-musica', name: 'Música+', amount: 9.99, chargesThisMonth: 2, daysSinceLastUse: 1, duplicateFrozen: false, cancelled: false, nextChargeInDays: 12 },
  { id: 's-video', name: 'Cine en casa', amount: 7.5, previousAmount: 5.99, chargesThisMonth: 1, daysSinceLastUse: 74, duplicateFrozen: false, cancelled: false, nextChargeInDays: 3 },
  { id: 's-nube', name: 'Nube de fotos', amount: 2.99, chargesThisMonth: 1, daysSinceLastUse: 3, duplicateFrozen: false, cancelled: false, nextChargeInDays: 7 },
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

const pending = (): ProposalState => ({
  status: 'pending',
  approvedAt: null,
  movementId: null,
  appliedAmount: 0,
  updatedAt: new Date().toISOString(),
})

/** Block 2 seed, same as the backend: in pesos it does not cover this week's light and phone. */
const LOCAL_START = 400
const LOCAL_BILLS = [
  { id: 'bl-luz', name: 'Luz y agua', amount: 620, dueInDays: 5 },
  { id: 'bl-celular', name: 'Plan de celular', amount: 280, dueInDays: 6 },
]
const mxn = (n: number) => `${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`
const weekPeriod = (from: Date, to: Date) =>
  from.getMonth() === to.getMonth()
    ? `semana del ${from.getDate()} al ${to.getDate()} de ${MONTHS[to.getMonth()]}`
    : `semana del ${from.getDate()} de ${MONTHS[from.getMonth()]} al ${to.getDate()} de ${MONTHS[to.getMonth()]}`
const forgottenMemory: string[] = []
const readNotifications: string[] = []

/** Block 3, same as the backend: habits (last time each one was done) and days the daily challenge was met. */
type Habit = 'decidir' | 'avisos' | 'coach' | 'memoria'
const habits: Partial<Record<Habit, string>> = {}
const dailyDone: string[] = []
const recordHabit = (h: Habit) => {
  habits[h] = new Date().toISOString()
}
const bogotaDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
const XP_DAILY = 10
const XP_PER_LEVEL = 200
const DAILY: (Pick<Mission, 'title' | 'description' | 'cta'> & { habit: Habit })[] = [
  { habit: 'decidir', title: 'Decide una propuesta', description: 'Aprueba o rechaza algo que te propusieron tus pets. Las dos cuentan.', cta: { label: 'Ver propuestas', href: '/chat#por-aprobar' } },
  { habit: 'avisos', title: 'Revisa un aviso', description: 'Toca la campana de arriba y abre uno de tus avisos.', cta: { label: 'Ir a la cartera', href: '/' } },
  { habit: 'coach', title: 'Lee tu coach de la semana', description: 'En Mi mes, abre la pestaña Coach de la semana.', cta: { label: 'Abrir reporte', href: '/reporte' } },
  { habit: 'memoria', title: 'Revisa lo que Pulpi sabe de ti', description: 'Mira qué aprendió de ti y borra lo que no quieras.', cta: { label: 'Ver memoria', href: '/memoria' } },
]
const DEMO_USERS: [string, number][] = [['Camila R.', 420], ['Mateo G.', 310], ['Lucía P.', 240], ['Andrés T.', 170], ['Sofía M.', 90]]

const createDB = (): MockDB => ({
  pets: initialPets(),
  customPets: [],
  rules: initialRules(),
  boxes: initialBoxes(),
  subscriptions: initialSubscriptions(),
  // Pulpi nunca propone (solo lectura): su estado existe solo para el tipo.
  proposals: { taxie: pending(), piggie: pending(), spike: pending(), pulpi: pending(), 'spike-precio': pending(), 'spike-pesos': pending() },
  localBalance: LOCAL_START,
  movements: [
    {
      id: 'm-income',
      actor: 'belo',
      title: `Pago de ${PAYMENT.from}`,
      amount: PAYMENT.amount,
      direction: 'in',
      createdAt: new Date(Date.now() - 2 * 60000).toISOString(),
      why: `Llegó tu pago de ${PAYMENT.from}. Belo Bot les pasó la tarea a tus pets.`,
      status: 'done',
    },
    ...pastMovements(),
  ],
  status: { paused: false },
  settings: { name: 'Valeria', belotag: '$valeria', requireApproval: true, maxPerMove: GLOBAL_CAPS.perMove, maxPerDay: GLOBAL_CAPS.perDay, streakQuincenas: 3, streakDaysLeft: 4, streakXp: 150, whatsappReports: true, fxAlertEnabled: true, fxAlertThreshold: 17.5, autoDepositImpuestos: false, autoDepositRindiendo: false },
  createdAt: new Date().toISOString(),
  referral: initialReferral(),
})

let db = createDB()
let idCounter = 0
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${++idCounter}`
const round = (n: number) => Math.round(n * 100) / 100
const box = (id: BoxId) => db.boxes.find((b) => b.id === id)!
const pet = (type: string) => db.pets.find((p) => p.type === type)

class MockApiError extends Error {}

/** Simulated rate and fee for "Convertir" (same as the backend's simulated Belo MCP). */
export const USDT_TO_LOCAL = { currency: 'MXN', rate: 18.2, fee: 0.012 } as const


/** Pets with the tools of their catalog (the only ones that can be granted). */
const ALLOWED_TOOLS: Record<string, string[]> = Object.fromEntries(initialPets().map((p) => [p.type, p.tools]))
const petsOut = () => db.pets.map((p) => ({ ...p, allowedTools: ALLOWED_TOOLS[p.type] ?? p.tools }))
let permissionLog: PermissionChange[] = []

/** Boxes with the emergency goal the person chose. */
const boxesOut = () => db.boxes.map((b) => (b.id === 'emergencias' ? { ...b, goal: db.rules.piggie.emergencyGoal } : b))
let pausedAt: string | null = null

/** Approved proposals of this session (the mock keeps one per pet), with their rule. */
function approvedProposals() {
  return Object.entries(db.proposals)
    .filter(([, s]) => s.status === 'approved' && s.approvedAt)
    .map(([key, s]) => ({ rule: buildProposalByKey(key)?.rule, amount: s.appliedAmount, approvedAt: s.approvedAt! }))
}

/** Same rule as the backend: 3 quincenas from the demo history, +1 once a saving or tax move is approved. */
function mockStreak(): Streak {
  const doneThisQuincena = approvedProposals().some((p) => p.rule === 'TAX_SPLIT' || p.rule === 'IDLE_SWEEP' || p.rule === 'EMERGENCY_FIRST')
  const current = 3 + (doneThisQuincena ? 1 : 0)
  const daysLeft = daysToNextIncome() + (doneThisQuincena ? 15 : 0)
  const nextDeadline = new Date(Date.now() + daysLeft * 24 * 60 * 60 * 1000).toISOString()
  return { current, best: current, nextDeadline, daysLeft, doneThisQuincena, xp: current * 50 }
}

function mockAchievements(): Achievement[] {
  const approved = approvedProposals().sort((a, b) => a.approvedAt.localeCompare(b.approvedAt))
  const firstOf = (rule: string) => approved.find((p) => p.rule === rule)?.approvedAt ?? null
  const taxAt = firstOf('TAX_SPLIT')
  const yieldAt = firstOf('IDLE_SWEEP')
  const duplicateAt = firstOf('DUPLICATE_SUB')
  const goal = db.rules.piggie.emergencyGoal
  const emergency = box('emergencias').amount
  const badge = (id: string, title: string, description: string, at: string | null, unlocked = at !== null, progress: Achievement['progress'] = null): Achievement => ({
    id,
    title,
    description,
    unlocked,
    unlockedAt: unlocked ? at : null,
    progress,
  })
  return [
    badge('primer-rendimiento', 'Primer ahorro en rendimiento', 'Aprobaste tu primer movimiento a MEXt.', yieldAt),
    badge('tres-quincenas-impuestos', '3 quincenas separando impuestos', 'Taxie separó tus impuestos tres quincenas. Es una estimación, no asesoría fiscal.', taxAt, taxAt !== null, { current: taxAt ? 3 : 2, target: 3 }),
    badge('duplicado-congelado', 'Duplicado congelado', 'Frenaste un cobro repetido con Spike.', duplicateAt),
    badge('pausaste-a-tiempo', 'Pausaste a tiempo', 'Usaste Pausar todos: tú tienes el control.', pausedAt),
    badge('fondo-completo', 'Fondo de emergencia completo', 'Tu fondo de emergencias llegó a su meta.', null, goal > 0 && emergency >= goal, { current: Math.min(emergency, goal), target: goal }),
  ]
}


/** Same totals and templates as the backend (the mock never calls an LLM). Month, or the last 7 days. */
function mockMonthlyReport(unit: 'mes' | 'semana' = 'mes'): MonthlyReport {
  const now = new Date()
  const weekFrom = now.getTime() - 7 * 24 * 60 * 60 * 1000
  const inMonth = (iso: string) => {
    const d = new Date(iso)
    if (unit === 'semana') return d.getTime() > weekFrom && d.getTime() <= now.getTime()
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  }
  const here = unit === 'mes' ? 'este mes' : 'esta semana'
  const Here = unit === 'mes' ? 'Este mes' : 'Esta semana'
  const sum = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0))
  const done = db.movements.filter((mv) => mv.status === 'done' && inMonth(mv.createdAt))
  const approved = approvedProposals().filter((p) => inMonth(p.approvedAt))
  const byRule = (...rules: string[]) => sum(approved.filter((p) => p.rule && rules.includes(p.rule)).map((p) => p.amount))
  const t = {
    in: sum(done.filter((mv) => mv.direction === 'in').map((mv) => mv.amount)),
    out: sum(done.filter((mv) => mv.direction === 'out').map((mv) => mv.amount)),
    taxesSaved: byRule('TAX_SPLIT'),
    yieldMoved: byRule('IDLE_SWEEP'),
    yieldEarnedEstimate: round(unit === 'mes' ? (box('rendimiento').amount * YIELD_RATE) / 12 : (box('rendimiento').amount * YIELD_RATE * 7) / 365),
    subscriptionsSaved: byRule('DUPLICATE_SUB', 'UNUSED_SUB', 'PRICE_HIKE'),
  }
  const f = formatUSDShort
  return {
    period: unit === 'mes' ? `${MONTHS[now.getMonth()]} ${now.getFullYear()}` : weekPeriod(new Date(weekFrom + 24 * 60 * 60 * 1000), now),
    totals: t,
    debate: [
      { petType: 'taxie', line: t.taxesSaved > 0 ? `${Here} separé ${f(t.taxesSaved)} para impuestos. Es una estimación, pero ya no te agarran desprevenida.` : `${Here} no separé nada para impuestos. En tu próximo pago te propongo el ${db.rules.taxie.percent}%.` },
      { petType: 'piggie', line: t.yieldMoved > 0 ? `Yo puse ${f(t.yieldMoved)} a rendir. Con lo que ya rinde son ≈ ${f(t.yieldEarnedEstimate)} ${here}, estimado.` : 'Tu plata quieta todavía no rinde. Cuando llegue tu pago te propongo moverla.' },
      { petType: 'spike', line: t.subscriptionsSaved > 0 ? `Y yo frené ${f(t.subscriptionsSaved)} en cobros de suscripciones que no tocaba pagar.` : 'Tus suscripciones estuvieron en orden. Sigo vigilando.' },
      { petType: 'piggie', line: `Entraron ${f(t.in)} y salieron ${f(t.out)}. Nada se movió sin tu sí.` },
    ],
    highlights: [
      ...(t.taxesSaved > 0 ? [`Taxie separó ${f(t.taxesSaved)} para impuestos (estimación, no asesoría fiscal).`] : []),
      ...(t.yieldMoved > 0 ? [`Piggie puso ${f(t.yieldMoved)} a rendir en MEXt 4.50% anual.`] : []),
      ...(t.subscriptionsSaved > 0 ? [`Spike frenó ${f(t.subscriptionsSaved)} en cobros de suscripciones.`] : []),
      `Entraron ${f(t.in)} y salieron ${f(t.out)}.`,
    ],
    source: 'plantilla',
  }
}

/** Same two routes as the backend's simulated MCP: USDT → MXN direct, or USDT → USD → MXN. */
const ROUTES = { direct: { rate: 18.2, fee: 0.012 }, toUsd: { fee: 0.001 }, usdTo: { rate: 18.35, fee: 0.004 } }
function mockQuote(amount: number): ConvertQuote {
  const to = USDT_TO_LOCAL.currency
  const direct: ConvertRoute = {
    label: `USDT → ${to} directo`,
    steps: [`USDT → ${to} (tasa ${ROUTES.direct.rate}, comisión ${ROUTES.direct.fee * 100}%)`],
    received: round(amount * (1 - ROUTES.direct.fee) * ROUTES.direct.rate),
    feeUsd: round(amount * ROUTES.direct.fee),
  }
  const usd = amount * (1 - ROUTES.toUsd.fee)
  const viaUsd: ConvertRoute = {
    label: `USDT → USD → ${to}`,
    steps: [`USDT → USD (comisión ${ROUTES.toUsd.fee * 100}%)`, `USD → ${to} (tasa ${ROUTES.usdTo.rate}, comisión ${ROUTES.usdTo.fee * 100}%)`],
    received: round(usd * (1 - ROUTES.usdTo.fee) * ROUTES.usdTo.rate),
    feeUsd: round(amount * ROUTES.toUsd.fee + usd * ROUTES.usdTo.fee),
  }
  const [chosen, other] = viaUsd.received > direct.received ? [viaUsd, direct] : [direct, viaUsd]
  return { amount: round(amount), to, chosen, other, saved: round(chosen.received - other.received) }
}

/** Days to the next payday (15th or end of month). */
function daysToNextIncome(now = new Date()) {
  const d = now.getDate()
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const next = d < 15 ? 15 : d < lastDay ? lastDay : lastDay + 15
  return Math.max(1, next - d)
}

function mockToday(): Today {
  const days = daysToNextIncome()
  const free = box('disponible').amount
  const pendingBills = db.subscriptions
    .filter((s) => !s.cancelled && s.nextChargeInDays !== undefined && s.nextChargeInDays <= days)
    .map((s) => ({ id: s.id, name: s.name, amount: s.amount, dueInDays: s.nextChargeInDays! }))
  const reserved = pendingBills.reduce((sum, b) => sum + b.amount, 0)
  return { canSpendToday: Math.max(0, round((free - reserved) / days)), daysToNextIncome: days, free, pendingBills }
}

const ALLOWED_PERCENT = [10, 15, 20, 25] as const
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const toNumber = (raw: string) => Number(raw.replace(/[$\s,]/g, ''))

/** Keyword parser (the backend uses Gemini first and this same idea as fallback). */
function mockParseRule(text: string): ParsedRule {
  const t = normalize(text)
  const percent = t.match(/(\d{1,2})\s*%/)?.[1]
  const monthly = t.match(/(?:mas de|tope de|hasta)\s*\$?\s*([\d.,]+)\s*(?:usd|dolares)?\s*(?:al|por|cada)\s*mes/)?.[1]
  const keep = t.match(/deja(?:r|me)?\s*(?:siempre\s*)?\$?\s*([\d.,]+)/)?.[1]
  const toYield = t.match(/(?:mueve|mover|pon(?:er)?|guarda)\s*(?:hasta|maximo)?\s*\$?\s*([\d.,]+)\s*a\s*rend/)?.[1]
  const ok = (update: RuleUpdate, understood: string, notes: string[] = []): ParsedRule => ({ understood, update, notes, source: 'palabras-clave' })

  if (percent && /impuest|pago|separa|aparta|guarda/.test(t)) {
    const n = Number(percent)
    const p = ALLOWED_PERCENT.find((v) => v === n)
    const max = monthly ? Math.round(toNumber(monthly)) : undefined
    if (p || max) {
      const rules = { ...(p ? { percent: p } : {}), ...(max ? { maxPerMonth: max } : {}) }
      const notes = p ? [] : [`Taxie separa 10, 15, 20 o 25%: ${n}% no está entre las opciones.`]
      return ok(
        { petType: 'taxie', rules },
        `Taxie separa ${p ? `el ${p}%` : 'lo de siempre'} de cada pago para impuestos${max ? `, pero nunca más de ${formatUSDShort(max)} al mes` : ''}. Es una estimación, no asesoría fiscal.`,
        notes,
      )
    }
  }
  if (keep || toYield) {
    const rules = { ...(keep ? { minFree: Math.round(toNumber(keep)) } : {}), ...(toYield ? { maxToYield: Math.round(toNumber(toYield)) } : {}) }
    const parts = [keep ? `deja siempre ${formatUSDShort(rules.minFree!)} libres` : '', toYield ? `mueve hasta ${formatUSDShort(rules.maxToYield!)} a rendimiento por pago` : '']
    return ok({ petType: 'piggie', rules }, `Piggie ${parts.filter(Boolean).join(' y ')}.`)
  }
  if (/duplicad|repetid/.test(t)) return ok({ petType: 'spike', rules: { duplicates: true } }, 'Spike te avisa de cobros duplicados.')
  if (/no us|sin uso/.test(t)) return ok({ petType: 'spike', rules: { unused: true } }, 'Spike te avisa de suscripciones que no usas.')
  return {
    understood: null,
    update: null,
    notes: ['No entendí una regla en esa frase. Prueba: «guarda el 15% de cada pago, pero nunca más de $200 al mes».'],
    source: 'palabras-clave',
  }
}

function mockSimulate(petType: RuleSimulation['petType']): RuleSimulation {
  const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000
  const incomes = db.movements.filter((m) => m.direction === 'in' && m.status === 'done' && new Date(m.createdAt).getTime() >= monthAgo)
  if (petType === 'taxie') {
    const { percent, maxPerMonth } = db.rules.taxie
    const raw = round(incomes.reduce((s, m) => s + (m.amount * percent) / 100, 0))
    const amount = maxPerMonth ? Math.min(raw, maxPerMonth) : raw
    return { petType, payments: incomes.length, amount, yearlyEarnings: null, text: `El último mes Taxie habría separado ${formatUSD(amount)} de ${incomes.length} pago(s). Es una estimación, no asesoría fiscal.` }
  }
  if (petType === 'piggie') {
    const amount = round(incomes.length * db.rules.piggie.maxToYield)
    const yearly = round(amount * YIELD_RATE)
    return { petType, payments: incomes.length, amount, yearlyEarnings: yearly, text: `El último mes Piggie habría movido hasta ${formatUSD(amount)} a rendimiento (MEXt 4.50% anual): ≈ ${formatUSD(yearly)} al año. Estimación con saldo simulado.` }
  }
  const repeated = db.subscriptions.filter((s) => s.chargesThisMonth > 1)
  const amount = round(repeated.reduce((s, x) => s + x.amount * (x.chargesThisMonth - 1), 0))
  return { petType, payments: repeated.length, amount, yearlyEarnings: null, text: `El último mes Spike habría frenado ${repeated.length} cobro(s) repetido(s): ${formatUSD(amount)}.` }
}

/** One example of a rule that chose to wait, so Historial shows how it reads. */
const SAMPLE_DECISIONS: SkippedDecision[] = [
  {
    id: 'd-demo-piggie',
    petType: 'piggie',
    rule: 'IDLE_SWEEP',
    reason: 'Piggie esperó: en 3 días se cobra Cine en casa ($7.50) y no quiso dejarte corta.',
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
  },
]

/** Cotización para la alerta de tipo de cambio (misma tasa del demo). */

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
    rule: RULE_OF[type],
    reviewedByAuditor: true,
    status: state.status,
    approvedAt: state.approvedAt,
    createdAt: db.createdAt,
    updatedAt: state.updatedAt,
    expiresAt: new Date(Date.parse(db.createdAt) + PROPOSAL_TTL_MS).toISOString(),
  }

  if (type === 'taxie') {
    const { percent } = db.rules.taxie
    const amount = state.status === 'approved' ? state.appliedAmount : round((PAYMENT.amount * percent) / 100)
    const before = state.status === 'approved' ? round(free + amount) : free
    return {
      ...base,
      order: 2,
      title: `Separar ${formatUSDShort(amount)} para impuestos`,
      ruleTitle: `${percent}% de cada pago a impuestos`,
      explanation: `Te pagaron ${formatUSDShort(PAYMENT.amount)}. Tu regla dice ${percent}% para impuestos: separo ${formatUSDShort(amount)}. Es una estimación, no asesoría fiscal.`,
      amount,
      auditorBlocked: null,
      effect: { kind: 'move', from: 'disponible', to: 'impuestos', amount },
      before: { label: 'libres', value: before, unit: 'usd' },
      after: [{ label: 'libres', value: round(before - amount), unit: 'usd' }],
      doneTitle: `Separó ${formatUSDShort(amount)} para impuestos`,
      doneWhy: `Taxie separó ${formatUSDShort(amount)} porque tu regla dice ${percent}% de cada pago. Es una estimación.`,
    }
  }

  if (type === 'piggie') {
    const { minFree, maxToYield } = db.rules.piggie
    // Priority: Piggie works on what Taxie leaves (a pending Taxie already has its money set aside).
    const taxiePending = db.proposals.taxie.status === 'pending' && pet('taxie')?.enabled
    const reserved = taxiePending ? round((PAYMENT.amount * db.rules.taxie.percent) / 100) : 0
    const before = state.status === 'approved' ? round(free + state.appliedAmount) : round(free - reserved)
    const limit = Math.min(maxToYield, pet('piggie')?.maxPerMove ?? maxToYield)
    const amount =
      state.status === 'approved' ? state.appliedAmount : round(Math.max(0, Math.min(limit, before - minFree)))
    const yearly = round(amount * YIELD_RATE)
    const afterTax = taxiePending || db.proposals.taxie.status === 'approved' ? 'Después de separar impuestos te quedan' : 'Tienes'
    return {
      ...base,
      order: 4,
      title: `Mover ${formatUSDShort(amount)} a rendimiento`,
      ruleTitle: `Dejar ${formatUSDShort(minFree)} libres y mover hasta ${formatUSDShort(limit)} a rendimiento`,
      explanation: `${afterTax} ${formatUSDShort(before)} libres. Tu regla deja ${formatUSDShort(minFree)} libres, así que muevo ${formatUSDShort(amount)} a MEXt (4.50% anual): ≈ ${formatUSD(yearly)} al año.`,
      amount,
      auditorBlocked: null,
      effect: { kind: 'move', from: 'disponible', to: 'rendimiento', amount },
      before: { label: 'libres', value: before, unit: 'usd' },
      after: [
        { label: 'libres', value: round(before - amount), unit: 'usd' },
        { label: 'rindiendo', value: round(box('rendimiento').amount + (state.status === 'approved' ? 0 : amount)), unit: 'usd' },
      ],
      doneTitle: `Movió ${formatUSDShort(amount)} a rendimiento`,
      doneWhy: `Piggie movió ${formatUSDShort(amount)} porque tu saldo libre pasaba de ${formatUSDShort(minFree)}.`,
    }
  }

  if (!db.rules.spike.duplicates && state.status === 'pending') return null
  const sub = db.subscriptions.find((s) => s.id === 's-musica')!
  return {
    ...base,
    order: 5,
    title: 'Congelar el cobro duplicado',
    ruleTitle: 'Avisarme de cobros duplicados',
    explanation: `Tu suscripción de ${sub.name} se cobró 2 veces este mes (${formatUSDShort(sub.amount)} cada vez). ¿Congelo el duplicado?`,
    amount: sub.amount,
    auditorBlocked: null,
    effect: { kind: 'freeze-duplicate', subscriptionId: sub.id },
    before: { label: 'cobros', value: 2, unit: 'cobros' },
    after: [{ label: 'cobro', value: 1, unit: 'cobros' }],
    doneTitle: 'Congeló el cobro duplicado',
    doneWhy: `Spike congeló el cobro repetido de ${sub.name} porque tu regla dice avisarte de cobros duplicados.`,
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
    rule: 'PRICE_HIKE',
    order: 6,
    title: `Tu suscripción de ${sub.name} subió de ${formatUSDShort(oldPrice)} a ${formatUSDShort(sub.amount)}`,
    ruleTitle: 'Avisarme de gastos raros',
    explanation: `Spike notó que ${sub.name} pasó de ${formatUSDShort(oldPrice)} a ${formatUSDShort(sub.amount)} al mes (+${formatUSDShort(increase)}). ¿La congelo para que no te cobre el aumento?`,
    amount: sub.amount,
    reviewedByAuditor: true,
    status: state.status,
    approvedAt: state.approvedAt,
    createdAt: db.createdAt,
    updatedAt: state.updatedAt,
    expiresAt: new Date(Date.parse(db.createdAt) + PROPOSAL_TTL_MS).toISOString(),
    auditorBlocked: null,
    effect: { kind: 'freeze-duplicate', subscriptionId: sub.id },
    before: { label: 'precio mensual', value: sub.amount, unit: 'usd' },
    after: [{ label: 'precio mensual', value: oldPrice, unit: 'usd' }],
    doneTitle: `Congeló el aumento de ${sub.name}`,
    doneWhy: `Spike congeló ${sub.name} para que no te cobre el aumento de ${formatUSDShort(oldPrice)} a ${formatUSDShort(sub.amount)}.`,
  }
}

/** Same as the backend's FX_BUDGET: convert only what is missing in pesos for this week's fixed bills. */
function buildFxProposal(): Proposal {
  const state = db.proposals['spike-pesos']
  const due = LOCAL_BILLS.reduce((s, b) => s + b.amount, 0)
  const shortfall = round(due - LOCAL_START)
  const amount = Math.ceil(round((shortfall / (mockQuote(100).chosen.received / 100)) * 100)) / 100
  const quote = mockQuote(amount)
  const got = quote.chosen.received
  const names = LOCAL_BILLS.map((b) => b.name).join(' y ')
  return {
    id: 'p-spike-pesos',
    petType: 'spike',
    rule: 'FX_BUDGET',
    order: 7,
    title: `Convertir ${amount} USDT a pesos para tus pagos fijos`,
    ruleTitle: 'Tener pesos para mis pagos fijos',
    explanation: `En ${LOCAL_BILLS[0].dueInDays} días vencen ${names} (${mxn(due)}) y en pesos tienes ${mxn(LOCAL_START)}. Convierto solo lo que falta: ${amount} USDT → ${mxn(got)} por ${quote.chosen.label}. Tasa simulada.`,
    amount,
    reviewedByAuditor: true,
    status: state.status,
    approvedAt: state.approvedAt,
    createdAt: db.createdAt,
    updatedAt: state.updatedAt,
    expiresAt: new Date(Date.parse(db.createdAt) + PROPOSAL_TTL_MS).toISOString(),
    auditorBlocked: null,
    effect: { kind: 'convert', from: 'disponible', amount, to: 'MXN', amountLocal: got },
    before: { label: 'en pesos', value: LOCAL_START, unit: 'mxn' },
    after: [
      { label: 'en pesos', value: round(LOCAL_START + got), unit: 'mxn' },
      { label: 'libres', value: round(box('disponible').amount - amount), unit: 'usd' },
    ],
    doneTitle: `Convirtió ${amount} USDT a pesos`,
    doneWhy: `Spike convirtió solo lo que faltaba para ${names}: ${mxn(got)}. Tasa simulada.`,
  }
}

function buildProposalByKey(key: string): Proposal | null {
  if (key === 'spike-precio') return buildPriceHikeProposal()
  if (key === 'spike-pesos') return buildFxProposal()
  return buildProposal(key as WorkerPetType)
}

/** Same checks as the backend Auditor (daily caps live only on the server). */
function auditorCheck(p: Proposal): string | null {
  if (p.status !== 'pending') return null
  const owner = pet(p.petType)
  if (!owner?.enabled) return `${owner?.name ?? 'Este pet'} está apagado: enciéndelo para aprobar esto.`
  const tool = p.rule === 'FX_BUDGET' ? 'convertir_moneda' : p.petType === 'pulpi' ? null : TOOL_OF[p.petType]
  if (!tool || !owner.tools.includes(tool)) return `${owner.name} no tiene permiso para esto.`
  if (Date.parse(p.expiresAt) < Date.now()) return 'Esta propuesta venció (duran 24 horas). Tus pets te harán una nueva.'
  if (p.effect.kind !== 'move' && p.effect.kind !== 'convert') return null
  if (p.amount <= 0) return 'El monto de esta propuesta no es válido.'
  if (p.amount > owner.maxPerMove) return `Supera el tope de ${owner.name}: ${formatUSDShort(owner.maxPerMove)} por movimiento.`
  if (p.amount > GLOBAL_CAPS.perMove) return `Supera el tope general de ${formatUSDShort(GLOBAL_CAPS.perMove)} por movimiento.`
  if (box(p.effect.from).amount < p.amount) return 'No hay saldo libre suficiente.'
  return null
}

function serializeProposals(): Proposal[] {
  return (['taxie', 'piggie', 'spike'] as const)
    .map(buildProposal)
    .concat(buildPriceHikeProposal(), buildFxProposal())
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
  const petType: WorkerPetType = key.startsWith('spike-') ? 'spike' : (key as WorkerPetType)
  return { key, petType, proposal: { ...proposal, auditorBlocked: auditorCheck(proposal) } }
}

function applyEffect(p: Proposal, direction: 1 | -1) {
  if (p.effect.kind === 'move') {
    box(p.effect.from).amount = round(box(p.effect.from).amount - direction * p.effect.amount)
    box(p.effect.to).amount = round(box(p.effect.to).amount + direction * p.effect.amount)
  } else if (p.effect.kind === 'convert') {
    box(p.effect.from).amount = round(box(p.effect.from).amount - direction * p.effect.amount)
    db.localBalance = round(db.localBalance + direction * p.effect.amountLocal)
  } else if (p.effect.kind === 'freeze-duplicate') {
    // ponytail: the mock only proposes moves and one freeze; pay-bill / cancel live in the backend.
    const { subscriptionId } = p.effect
    const sub = db.subscriptions.find((s) => s.id === subscriptionId)!
    sub.duplicateFrozen = direction === 1
    sub.chargesThisMonth = direction === 1 ? 1 : 2
  }
}

type Handler = (params: Record<string, string>, body: any) => unknown

const routes: { method: string; pattern: string; handler: Handler }[] = [
  { method: 'GET', pattern: '/pets', handler: () => petsOut() },
  { method: 'GET', pattern: '/pets/:tipo/permissions', handler: ({ tipo }) => permissionLog.filter((l) => l.petType === tipo) },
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
    handler: ({ tipo }, body: { maxPerMove?: number; dailyCap?: number; mode?: Pet['mode']; tools?: string[] }) => {
      const p = pet(tipo)
      if (!p) throw new MockApiError('No encontramos ese pet.')
      if (p.locked) throw new MockApiError('El Auditor siempre está activo para protegerte.')
      if (typeof body?.maxPerMove === 'number' && body.maxPerMove > GLOBAL_CAPS.perMove) {
        throw new MockApiError(`El tope por movimiento no puede pasar de ${formatUSDShort(GLOBAL_CAPS.perMove)}.`)
      }
      if (typeof body?.maxPerMove === 'number') p.maxPerMove = Math.max(0, Math.round(body.maxPerMove))
      if (typeof body?.dailyCap === 'number') {
        if (body.dailyCap > GLOBAL_CAPS.perDay) throw new MockApiError(`El tope diario no puede pasar de ${formatUSDShort(GLOBAL_CAPS.perDay)}.`)
        p.dailyCap = Math.max(0, Math.round(body.dailyCap))
      }
      if (body?.tools) {
        const allowed = ALLOWED_TOOLS[p.type] ?? []
        const foreign = body.tools.find((t) => !allowed.includes(t))
        if (foreign) throw new MockApiError(`${p.name} no puede usar «${foreign}»: no está en su catálogo.`)
        const next = allowed.filter((t) => body.tools!.includes(t))
        const at = new Date().toISOString()
        const log = (tool: string, action: PermissionChange['action']): PermissionChange => ({ id: nextId('perm'), petType: p.type, tool, action, at })
        permissionLog = [
          ...next.filter((t) => !p.tools.includes(t)).map((t) => log(t, 'granted')),
          ...p.tools.filter((t) => !next.includes(t)).map((t) => log(t, 'revoked')),
          ...permissionLog,
        ].slice(0, 100)
        p.tools = next
      }
      if (body?.mode) {
        p.mode = body.mode
        if (p.type === 'piggie') db.rules.piggie.mode = body.mode
      }
      return { ...p, allowedTools: ALLOWED_TOOLS[p.type] ?? p.tools }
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
    pattern: '/rules/parse',
    handler: (_, body: { text?: string }) => {
      const text = body?.text?.trim() ?? ''
      if (text.length < 3) throw new MockApiError('Escribe tu regla con unas palabras más.')
      return mockParseRule(text)
    },
  },
  {
    method: 'GET',
    pattern: '/rules/:petType/simulate',
    handler: ({ petType }) => {
      if (petType !== 'taxie' && petType !== 'piggie' && petType !== 'spike') throw new MockApiError('Ese pet no tiene regla que simular.')
      return mockSimulate(petType)
    },
  },
  { method: 'GET', pattern: '/today', handler: () => mockToday() },
  { method: 'GET', pattern: '/streak', handler: () => mockStreak() },
  { method: 'GET', pattern: '/achievements', handler: () => mockAchievements() },
  { method: 'GET', pattern: '/report/monthly', handler: () => mockMonthlyReport() },
  {
    method: 'GET',
    pattern: '/report/weekly',
    handler: (): WeeklyReport => {
      recordHabit('coach')
      return { ...mockMonthlyReport('semana'), recommendations: mockRecommendations() }
    },
  },
  { method: 'GET', pattern: '/fx', handler: () => mockFx() },
  {
    method: 'GET',
    pattern: '/memory',
    handler: (_, query: { vista?: string }) => {
      if (query?.vista) recordHabit('memoria')
      return mockMemory()
    },
  },
  { method: 'GET', pattern: '/missions', handler: () => mockMissions() },
  { method: 'GET', pattern: '/moods', handler: () => mockMoods() },
  { method: 'GET', pattern: '/ranking', handler: () => mockRanking() },
  {
    method: 'DELETE',
    pattern: '/memory/:id',
    handler: ({ id }) => {
      if (!mockMemory().some((m) => m.id === id)) throw new MockApiError('Pulpi ya no recuerda eso.')
      forgottenMemory.push(id)
      return mockMemory()
    },
  },
  { method: 'GET', pattern: '/recommendations', handler: () => mockRecommendations() },
  { method: 'GET', pattern: '/notifications', handler: () => mockNotifications() },
  {
    method: 'POST',
    pattern: '/notifications/:id/read',
    handler: ({ id }) => {
      if (!readNotifications.includes(id)) readNotifications.push(id)
      recordHabit('avisos')
      return mockNotifications()
    },
  },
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
      if (proposal.auditorBlocked) throw new MockApiError(proposal.auditorBlocked)
      applyEffect(proposal, 1)
      const movement = addMovement({
        actor: petType,
        title: proposal.doneTitle,
        amount: proposal.amount,
        direction: proposal.effect.kind === 'move' ? 'internal' : proposal.effect.kind === 'convert' ? 'out' : 'none',
        why: proposal.doneWhy,
        status: 'done',
      })
      db.proposals[key] = {
        status: 'approved',
        approvedAt: new Date().toISOString(),
        movementId: movement.id,
        appliedAmount: proposal.amount,
        updatedAt: new Date().toISOString(),
      }
      recordHabit('decidir')
      return { ...buildProposalByKey(key)!, boxes: boxesOut() }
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
      recordHabit('decidir')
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
      return { ...buildProposalByKey(key)!, boxes: boxesOut() }
    },
  },
  {
    method: 'POST',
    pattern: '/pause-all',
    handler: (_, body: { paused: boolean }) => {
      db.status.paused = Boolean(body?.paused)
      if (db.status.paused && !pausedAt) pausedAt = new Date().toISOString()
      return db.status
    },
  },
  { method: 'GET', pattern: '/status', handler: () => db.status },
  // ponytail: the mock engine never skips; one fixed example shows how a skipped decision reads.
  { method: 'GET', pattern: '/decisions', handler: () => SAMPLE_DECISIONS },
  { method: 'GET', pattern: '/movements', handler: () => db.movements },
  { method: 'GET', pattern: '/boxes', handler: () => boxesOut() },
  { method: 'GET', pattern: '/subscriptions', handler: () => db.subscriptions },
  { method: 'GET', pattern: '/settings', handler: () => db.settings },
  { method: 'GET', pattern: '/referral', handler: () => db.referral },
  {
    method: 'PATCH',
    pattern: '/settings',
    handler: (_, body: Partial<Settings>) => {
      if (body?.requireApproval === false) {
        throw new MockApiError('Pedir tu aprobación siempre está activo: ningún pet mueve dinero sin tu sí.')
      }
      if (body?.name !== undefined) db.settings = { ...db.settings, name: body.name }
      if (typeof body?.whatsappReports === 'boolean') db.settings = { ...db.settings, whatsappReports: body.whatsappReports }
      if (typeof body?.fxAlertEnabled === 'boolean') db.settings = { ...db.settings, fxAlertEnabled: body.fxAlertEnabled }
      for (const k of ['autoDepositImpuestos', 'autoDepositRindiendo'] as const)
        if (typeof body?.[k] === 'boolean') db.settings = { ...db.settings, [k]: body[k] }
      if (typeof body?.whatsappPhone === 'string' && /^(\+\d{8,15})?$/.test(body.whatsappPhone)) db.settings = { ...db.settings, whatsappPhone: body.whatsappPhone }
      if (typeof body?.fxAlertThreshold === 'number' && body.fxAlertThreshold >= 15 && body.fxAlertThreshold <= 20)
        db.settings = { ...db.settings, fxAlertThreshold: body.fxAlertThreshold }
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
    method: 'GET',
    pattern: '/wallet/convert/quote',
    handler: (_, query: { amount?: string }) => {
      const amount = Number(query?.amount)
      if (!Number.isFinite(amount) || amount <= 0) throw new MockApiError('Escribe un monto mayor a 0.')
      return mockQuote(amount)
    },
  },
  {
    method: 'POST',
    pattern: '/wallet/convert',
    handler: (_, body: { amount: number }) => {
      const amount = validAmount(body?.amount, box('disponible').amount)
      const quote = mockQuote(amount)
      box('disponible').amount = round(box('disponible').amount - amount)
      return addMovement({
        actor: 'user',
        title: `Convertiste a ${USDT_TO_LOCAL.currency}`,
        amount,
        direction: 'out',
        why: `Cambiaste ${amount} USDT por ${quote.chosen.received.toFixed(2)} ${quote.to}. Ruta ${quote.chosen.label}: recibiste ${quote.saved.toFixed(2)} ${quote.to} más que por ${quote.other.label}. Datos simulados.`,
        status: 'done',
      })
    },
  },
  {
    method: 'POST',
    pattern: '/simulate/income',
    handler: () => {
      const { settings, rules, pets, customPets, referral } = db
      db = createDB()
      db.settings = settings
      db.rules = rules
      db.pets = pets
      db.customPets = customPets
      db.referral = referral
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
    // GET handlers read the query string; the others, the body.
    const query = Object.fromEntries(new URLSearchParams(path.split('?')[1] ?? ''))
    if (params) return clone(route.handler(params, method === 'GET' ? query : body)) as T
  }
  throw new MockApiError(`Ruta simulada desconocida: ${method} ${path}`)
}

/** Synchronous snapshot used as SWR fallback so the first render already has data. */
export function mockSnapshot() {
  return clone({
    '/pets': petsOut(),
    '/today': mockToday(),
    '/custom-pets': db.customPets,
    '/tools': PET_TOOLS,
    '/rules': db.rules,
    '/proposals': serializeProposals(),
    '/movements': db.movements,
    '/boxes': boxesOut(),
    '/streak': mockStreak(),
    '/fx': mockFx(),
    '/recommendations': mockRecommendations(),
    '/notifications': mockNotifications(),
    '/subscriptions': db.subscriptions,
    '/status': db.status,
    '/decisions': SAMPLE_DECISIONS,
    '/settings': db.settings,
    '/referral': db.referral,
  })
}

/** Same factors as the backend: today's USD → MXN against the last 7 days (simulated). */
const FX_HISTORY = [0.982, 0.985, 0.979, 0.988, 0.984, 0.99, 0.986]
function mockFx(): Fx {
  const current = ROUTES.usdTo.rate
  const day = 24 * 60 * 60 * 1000
  const history = FX_HISTORY.map((k, i) => ({ date: new Date(Date.now() - (FX_HISTORY.length - i) * day).toISOString().slice(0, 10), rate: round(current * k) }))
  const average7d = round(history.reduce((s, h) => s + h.rate, 0) / history.length)
  const diffPercent = round(((current - average7d) / average7d) * 100)
  return { pair: 'USD/MXN', current, average7d, diffPercent, better: diffPercent > 1, history, source: 'simulado' }
}

/** What Pulpi knows, derived from use like the backend; what the person deletes does not come back. */
function mockMemory(): MemoryFact[] {
  const payers = [...new Set(db.movements.filter((m) => m.direction === 'in' && m.title.startsWith('Pago de ')).map((m) => m.title.replace(/^Pago de /, '')))]
  const subs = db.subscriptions.filter((s) => !s.cancelled).sort((a, b) => b.amount - a.amount)
  const { taxie, piggie } = db.rules
  const facts: [string, string, string][] = [
    ...(payers.length ? [['clientes', `Cobras de ${payers.join(' y ')}.`, 'movimientos'] as [string, string, string]] : []),
    ...(subs[0] ? [['suscripcion-cara', `Tu suscripción más cara es ${subs[0].name} (${formatUSD(subs[0].amount)} al mes).`, 'suscripciones'] as [string, string, string]] : []),
    ['modo', `Prefieres que Piggie vaya en modo ${piggie.mode}.`, 'reglas'],
    ['impuestos', `Separas el ${taxie.percent}% de cada pago para impuestos.`, 'reglas'],
    ['meta-emergencias', `Tu meta de emergencias es ${formatUSDShort(piggie.emergencyGoal)}.`, 'reglas'],
    ['pagos-pesos', `Pagas ${LOCAL_BILLS.map((b) => b.name).join(' y ')} en pesos (${mxn(LOCAL_BILLS.reduce((s, b) => s + b.amount, 0))} al mes).`, 'pagos fijos'],
  ]
  return facts
    .map(([key, fact, source]) => ({ id: `mem-${key}`, userId: 'valeria', fact, source, createdAt: db.createdAt }))
    .filter((m) => !forgottenMemory.includes(m.id))
}

/** At most 3, from the data, each with its action (same rules as the backend). */
function mockRecommendations(): Recommendation[] {
  const out: Recommendation[] = []
  for (const s of db.subscriptions.filter((x) => !x.cancelled && x.daysSinceLastUse >= 60)) {
    const rose = s.previousAmount && s.amount > s.previousAmount ? ` y subió de ${formatUSD(s.previousAmount)}` : ''
    out.push({ id: `rec-sub-${s.id}`, title: `No usas ${s.name} hace ${s.daysSinceLastUse} días`, body: `Te cuesta ${formatUSD(s.amount)} al mes${rose}. Spike puede proponerte cancelarla; tú decides.`, cta: { label: 'Revisar suscripción', href: '/pets#suscripciones' } })
  }
  const goal = db.rules.piggie.emergencyGoal
  const emergency = box('emergencias').amount
  if (emergency < goal) {
    out.push({ id: 'rec-emergencias', title: `Te faltan ${formatUSD(round(goal - emergency))} para tu fondo de emergencias`, body: 'Piggie lo llena antes de mover plata a rendimiento.', cta: { label: 'Ver cajitas', href: '/cajitas' } })
  }
  if (!db.rules.taxie.maxPerMonth) {
    out.push({ id: 'rec-taxie-tope', title: 'Ponle un tope a Taxie', body: `Hoy separa el ${db.rules.taxie.percent}% de cada pago sin techo. Escribe una regla como "nunca más de $200 al mes".`, cta: { label: 'Crear regla', href: '/configuracion#regla' } })
  }
  return out.slice(0, 3)
}

/** Notices from the state, each with a button that leads to it. None moves money. */
function mockNotifications(): AppNotification[] {
  const pendingList = serializeProposals().filter((p) => p.status === 'pending' && !p.auditorBlocked)
  const fx = mockFx()
  const streak = mockStreak()
  const fxPending = pendingList.some((p) => p.rule === 'FX_BUDGET')
  const out: Omit<AppNotification, 'read'>[] = []
  if (pendingList.length) {
    out.push({ id: `propuestas-${pendingList.length}`, title: `Tienes ${pendingList.length} ${pendingList.length === 1 ? 'propuesta' : 'propuestas'} por aprobar`, body: 'Nada se mueve hasta que tú apruebes.', cta: { label: 'Revisar', href: '/chat#por-aprobar' } })
  }
  if (fx.better) {
    out.push({ id: `fx-${new Date().toISOString().slice(0, 10)}`, title: 'Hoy tu dólar rinde más', body: `1 USD = ${fx.current} MXN, ${fx.diffPercent}% más que el promedio de 7 días (${fx.average7d}). Tasas simuladas.`, cta: { label: 'Ver propuesta', href: fxPending ? '/chat#por-aprobar' : '/#pesos' } })
  }
  // Same as the backend: bills in pesos due this week always get a reminder.
  for (const b of LOCAL_BILLS) out.push({ id: `pago-${b.id}`, title: `${b.name} vence en ${b.dueInDays} días`, body: `Son ${mxn(b.amount)}. Spike revisa si te alcanzan los pesos.`, cta: { label: 'Ver mis pesos', href: '/#pesos' } })

  if (!streak.doneThisQuincena && streak.daysLeft <= 3) {
    out.push({ id: `racha-${streak.nextDeadline.slice(0, 10)}`, title: `Tu racha vence en ${streak.daysLeft} ${streak.daysLeft === 1 ? 'día' : 'días'}`, body: 'Separa impuestos o ahorra algo esta quincena para no perderla.', cta: { label: 'Ver mi racha', href: '/#racha' } })
  }
  const rec = mockRecommendations()[0]
  if (rec) out.push(rec)
  return out.map((n) => ({ ...n, read: readNotifications.includes(n.id) }))
}

/** Same as the backend: XP = streak + missions done + daily challenges. Never by amounts. */
function mockMissions(): Missions {
  const now = new Date()
  const today = bogotaDay(now)
  const pick = DAILY[Math.floor(Date.parse(today) / 86_400_000) % DAILY.length]!
  const last = habits[pick.habit]
  const done = last !== undefined && bogotaDay(new Date(last)) === today
  if (done && !dailyDone.includes(today)) dailyDone.push(today)

  const mission = (id: string, title: string, description: string, xp: number, isDone: boolean, label: string, href: string): Mission => ({ id, title, description, xp, done: isDone, cta: { label, href } })
  const decided = Object.entries(db.proposals).some(([k, p]) => k !== 'pulpi' && p.status !== 'pending')
  const missions = [
    mission('primera-decision', 'Decide tu primera propuesta', 'Aprobar o rechazar: lo importante es que decidas tú.', 20, decided, 'Ver propuestas', '/chat#por-aprobar'),
    mission('tope-taxie', 'Ponle un tope a Taxie', 'Escribe una regla con tus palabras, como "nunca más de $200 al mes".', 30, (db.rules.taxie.maxPerMonth ?? 0) > 0, 'Crear regla', '/configuracion#regla'),
    mission('pausa', 'Prueba Pausar todos', 'Está arriba a la derecha. Tus pets dejan de proponer hasta que lo quites.', 20, pausedAt !== null, 'Ir a la cartera', '/'),
    mission('memoria', 'Revisa lo que Pulpi sabe de ti', 'Tú decides qué recuerda.', 15, habits.memoria !== undefined, 'Ver memoria', '/memoria'),
    mission('fondo', 'Completa tu fondo de emergencias', 'Piggie lo llena antes de mover plata a rendimiento.', 40, box('emergencias').amount >= db.rules.piggie.emergencyGoal, 'Ver cajitas', '/cajitas'),
  ]
  const streak = mockStreak().xp
  const fromMissions = missions.filter((m) => m.done).reduce((s, m) => s + m.xp, 0)
  const daily = dailyDone.length * XP_DAILY
  const total = streak + fromMissions + daily
  const level = Math.floor(total / XP_PER_LEVEL) + 1
  return {
    xp: { total, streak, missions: fromMissions, daily, level, levelFloor: (level - 1) * XP_PER_LEVEL, nextLevelAt: level * XP_PER_LEVEL },
    daily: { id: `reto-${today}`, title: pick.title, description: pick.description, xp: XP_DAILY, done, cta: pick.cta },
    missions,
  }
}

/** Same rules as the backend: asleep → worried → waiting for you → happy → calm. */
function mockMoods(): PetMood[] {
  const pendingList = serializeProposals().filter((p) => p.status === 'pending')
  const waits = (t: PetMood['petType']) => pendingList.some((p) => p.petType === t)
  const emergencias = box('emergencias').amount
  const goal = db.rules.piggie.emergencyGoal
  const streak = mockStreak()
  const duplicate = db.subscriptions.find((s) => s.chargesThisMonth > 1 && !s.duplicateFrozen && !s.cancelled)
  const review = { label: 'Revisar', href: '/chat#por-aprobar' }
  type Case = [boolean, PetMood['mood'], string, PetMood['cta']]
  const mood = (petType: PetMood['petType'], ...cases: Case[]): PetMood => {
    if (db.status.paused) return { petType, mood: 'dormido', reason: 'Pausaste a todos. Descansa hasta que lo reactives.', cta: null }
    if (!pet(petType)?.enabled) return { petType, mood: 'dormido', reason: 'Está apagado.', cta: { label: 'Encender', href: '/pets' } }
    const [, m, reason, cta] = cases.find(([when]) => when) ?? [true, 'tranquilo', 'Todo en calma.', null]
    return { petType, mood: m, reason, cta }
  }
  return [
    mood(
      'taxie',
      [!streak.doneThisQuincena && streak.daysLeft <= 3, 'preocupado', `Tu racha vence en ${streak.daysLeft} días y esta quincena no has separado impuestos.`, review],
      [waits('taxie'), 'atento', 'Te propuso separar impuestos y espera tu decisión.', review],
      [streak.doneThisQuincena, 'feliz', 'Ya separaste impuestos esta quincena.', null],
      [true, 'tranquilo', 'Espera tu próximo pago para proponerte algo.', null],
    ),
    mood(
      'piggie',
      [emergencias < goal, 'preocupado', `Tu fondo de emergencias va en ${formatUSD(emergencias)} de ${formatUSD(goal)}.`, { label: 'Ver cajitas', href: '/cajitas' }],
      [waits('piggie'), 'atento', 'Tiene una idea para tu plata quieta y espera tu decisión.', review],
      [box('rendimiento').amount > 0, 'feliz', 'Tu fondo está completo y tu plata quieta ya rinde.', null],
      [true, 'tranquilo', 'Tu fondo está completo.', null],
    ),
    mood(
      'spike',
      [duplicate !== undefined, 'preocupado', `${duplicate?.name ?? 'Una suscripción'} te cobró dos veces este mes.`, review],
      [waits('spike'), 'atento', 'Tiene algo para que revises.', review],
      [true, 'feliz', 'Tus suscripciones están en orden.', null],
    ),
  ]
}

/** Your habit XP against fictional users, marked as demo. */
function mockRanking(): Ranking {
  const rows = [
    ...DEMO_USERS.map(([name, xp]) => ({ name, xp, you: false, demo: true })),
    { name: db.settings.name, xp: mockMissions().xp.total, you: true, demo: false },
  ].sort((a, b) => b.xp - a.xp || Number(b.you) - Number(a.you))
  return {
    entries: rows.map((r, i) => ({ position: i + 1, ...r })),
    note: 'Ranking de demostración: los demás usuarios son ficticios. Se compite por hábitos, nunca por cuánta plata tienes.',
  }
}
