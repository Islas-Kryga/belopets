export type PetType = 'piggie' | 'spike' | 'taxie' | 'auditor' | 'pulpi'
export type WorkerPetType = Exclude<PetType, 'auditor'>
export type ActorType = PetType | 'belo' | 'user'
export type PetMode = 'cauteloso' | 'equilibrado' | 'intenso'
export type BoxId = 'disponible' | 'impuestos' | 'rendimiento'

export interface Pet {
  type: PetType
  name: string
  job: string
  description: string
  can: string[]
  cannot: string[]
  maxPerMove: number
  mode: PetMode
  enabled: boolean
  locked: boolean
  /** Nivel del pet: sube cuando cumples tus reglas varias quincenas seguidas. */
  level?: number
  /** Quincenas seguidas cumpliendo las reglas. */
  streakWeeks?: number
}

/** A tool a pet can use. Tools that move money always need the user's approval. */
export interface PetTool {
  id: string
  name: string
  description: string
  movesMoney: boolean
}

/** A Belopet created by the user from the tool catalog. */
export interface CustomPet {
  id: string
  name: string
  job: string
  icon: string
  tools: string[]
  maxPerMove: number
  mode: PetMode
  enabled: boolean
  createdAt: string
}

export type NewCustomPet = Pick<CustomPet, 'name' | 'job' | 'icon' | 'tools' | 'maxPerMove' | 'mode'>

export interface TaxieRules {
  percent: 10 | 15 | 20 | 25
}

export interface PiggieRules {
  minFree: number
  maxToYield: number
  mode: PetMode
}

export interface SpikeRules {
  duplicates: boolean
  unused: boolean
  unusual: boolean
}

export interface RuleSet {
  taxie: TaxieRules
  piggie: PiggieRules
  spike: SpikeRules
}

/** Body for POST /rules: one pet's partial rule update. */
export type RuleUpdate =
  | { petType: 'taxie'; rules: Partial<TaxieRules> }
  | { petType: 'piggie'; rules: Partial<PiggieRules> }
  | { petType: 'spike'; rules: Partial<SpikeRules> }

export interface Box {
  id: BoxId
  name: string
  group: 'disponible' | 'reservado'
  amount: number
  petType: PetType | null
  note?: string
}

export interface Snapshot {
  label: string
  value: number
  unit: 'usd' | 'cobros'
}

export type ProposalEffect =
  | { kind: 'move'; from: BoxId; to: BoxId; amount: number }
  | { kind: 'freeze-duplicate'; subscriptionId: string }

export interface Proposal {
  id: string
  petType: WorkerPetType
  order: number
  title: string
  ruleTitle: string
  explanation: string
  amount: number
  reviewedByAuditor: boolean
  auditorBlocked: string | null
  status: 'pending' | 'approved' | 'rejected'
  approvedAt: string | null
  effect: ProposalEffect
  before: Snapshot
  after: Snapshot[]
  doneTitle: string
  doneWhy: string
}

export interface Movement {
  id: string
  actor: ActorType
  title: string
  amount: number
  direction: 'in' | 'out' | 'internal' | 'none'
  createdAt: string
  why: string
  status: 'done' | 'rejected' | 'undone'
}

/** Propuesta proactiva de Pupi: convertir solo lo necesario para la semana, con tu aprobación. */
export interface ProactiveConversion {
  id: string
  petType: 'belo'
  kind: 'conversion'
  amount: number
  currency: string
  rate: number
  reason: string
  fxHint: string
}

export interface Subscription {
  id: string
  name: string
  amount: number
  /** Precio mensual anterior, cuando subió de precio. */
  previousAmount?: number
  chargesThisMonth: number
  daysSinceLastUse: number
  duplicateFrozen: boolean
  /** Días que faltan para el próximo cobro. Opcional: el backend real puede no mandarlo. */
  nextChargeInDays?: number
}

export interface Status {
  paused: boolean
}

/** One line of the monthly pets debate. */
export interface DebateLine {
  pet: WorkerPetType | 'auditor'
  text: string
}

/** The end-of-month debate: the pets discuss the month's stats and deliver a report. */
export interface MonthlyDebate {
  month: string
  lines: DebateLine[]
  report: {
    spentLess: number
    subscriptionsMore: number
    income: number
    incomeDown: boolean
    saved: number
  }
}

export interface Settings {
  name: string
  belotag: string
  /** Tope total que los pets pueden mover en un día (USD). */
  maxPerDay: number
  /** Candado: ningún pet mueve dinero sin tu aprobación. Siempre true; no se puede apagar. */
  requireApproval: boolean
  streakQuincenas?: number
  streakDaysLeft?: number
  streakXp?: number
  /** El reporte mensual llega por WhatsApp (solo el resumen). Si es false, no llega nada. */
  whatsappReports?: boolean
  /** Avisar cuando el dólar baje del umbral. */
  fxAlertEnabled?: boolean
  /** Umbral de la alerta: avisa cuando 1 USD₮ valga menos de esto en MXN. */
  fxAlertThreshold?: number
  /** Piggie aparta solo a Rindiendo cada quincena. */
  autoDepositRindiendo?: boolean
  /** Taxie separa solo los impuestos de cada pago. */
  autoDepositImpuestos?: boolean
}

/** Cotización USD₮ → moneda local (simulada con la tasa del demo). */
export interface FxQuote {
  rate: number
  currency: string
}

/** Una misión del referido: la completa tu amigo para que Belo te pague el referido. */
export interface ReferralMission {
  id: string
  title: string
  done: boolean
}

/** Referidos de Belo (programa de misiones): tú ganas USDT 3 por amigo, tu amigo recibe USDT 5. */
export interface Referral {
  code: string
  referrerReward: number
  referredReward: number
  invited: number
  earned: number
  missions: ReferralMission[]
}

/** Reto de hoy: un hábito chico al día que suma XP a tu racha. */
export interface DailyChallenge {
  id: string
  title: string
  xp: number
  done: boolean
}

/** Misión con XP: un logro chico que te acerca al premio de la quincena. */
export interface Mission {
  id: string
  title: string
  xp: number
  done: boolean
  pet: WorkerPetType
}
