export type PetType = 'piggie' | 'spike' | 'taxie' | 'auditor' | 'pulpi'
export type WorkerPetType = Exclude<PetType, 'auditor'>
export type ActorType = PetType | 'belo' | 'user'
export type PetMode = 'cauteloso' | 'equilibrado' | 'intenso'
export type BoxId = 'disponible' | 'impuestos' | 'rendimiento' | 'emergencias'
/** Fixed engine rules, by priority: fixed bills → taxes → emergencies → savings → subscriptions. */
export type RuleId = 'BILL_PAY' | 'TAX_SPLIT' | 'EMERGENCY_FIRST' | 'IDLE_SWEEP' | 'DUPLICATE_SUB' | 'UNUSED_SUB' | 'FX_BUDGET'
/** Mock only for now (Spike caza subidas de precio); the backend engine does not propose it yet. */
| 'PRICE_HIKE'

export interface Pet {
  type: PetType
  name: string
  job: string
  description: string
  can: string[]
  cannot: string[]
  maxPerMove: number
  /** Most this pet can move in one day (server-enforced). */
  dailyCap: number
  /** Tools it may use; the Auditor blocks any other. */
  tools: string[]
  /** Herramientas de su catálogo: las únicas que se le pueden dar. */
  allowedTools?: string[]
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
  /** Tope de lo que Taxie separa en un mes. */
  maxPerMonth?: number
}

export interface PiggieRules {
  minFree: number
  maxToYield: number
  mode: PetMode
  /** Meta del fondo de emergencias: Piggie lo llena antes de poner plata a rendir. */
  emergencyGoal: number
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
  /** Goal for reserved boxes. */
  goal?: number
}

export interface Snapshot {
  label: string
  value: number
  unit: 'usd' | 'cobros' | 'mxn'
}

export type ProposalEffect =
  | { kind: 'move'; from: BoxId; to: BoxId; amount: number }
  | { kind: 'pay-bill'; billId: string; from: BoxId; amount: number }
  | { kind: 'freeze-duplicate'; subscriptionId: string }
  | { kind: 'cancel-subscription'; subscriptionId: string }
  /** USDT → local currency; `amountLocal` is what the MCP quoted when proposing (simulated). */
  | { kind: 'convert'; from: BoxId; amount: number; to: string; amountLocal: number }

export interface Proposal {
  id: string
  petType: WorkerPetType
  rule: RuleId
  /** Rule priority (1 = fixed bills). */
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
  createdAt: string
  /** Changes on approve / reject / undo (`GET /proposals?since=`). */
  updatedAt: string
  /** After this the Auditor blocks it (24 h). */
  expiresAt: string
}

/** Approve and undo answer with the proposal and the boxes already updated. */
export type ProposalWithBoxes = Proposal & { boxes: Box[] }

/** A rule that chose not to propose so it would not leave a higher-priority one short. */
export interface SkippedDecision {
  id: string
  petType: WorkerPetType
  rule: RuleId
  reason: string
  createdAt: string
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

/** GET /fx: today's simulated USD → local rate against its 7-day average. */
export interface Fx {
  pair: string
  current: number
  average7d: number
  diffPercent: number
  better: boolean
  history: { date: string; rate: number }[]
  source: 'simulado'
}

/** GET /memory: one row of user_memory. */
export interface MemoryFact {
  id: string
  userId: string
  fact: string
  source: string
  createdAt: string
}

export interface Cta {
  label: string
  href: string
}

/** GET /recommendations: at most 3, each with its action. */
export interface Recommendation {
  id: string
  title: string
  body: string
  cta: Cta
}

/** GET /missions: one mission or today's challenge. Fixed XP per habit, never by amounts. */
export interface Mission {
  id: string
  title: string
  description: string
  xp: number
  done: boolean
  cta: Cta
}

export interface Missions {
  xp: { total: number; streak: number; missions: number; daily: number; level: number; levelFloor: number; nextLevelAt: number }
  daily: Mission
  missions: Mission[]
}

export type Mood = 'feliz' | 'tranquilo' | 'atento' | 'preocupado' | 'dormido'

/** GET /moods: how each pet feels about your money (fixed rules, no LLM). */
export interface PetMood {
  petType: 'taxie' | 'piggie' | 'spike'
  mood: Mood
  reason: string
  cta: Cta | null
}

/** GET /ranking: habit XP. Everyone but you is fictional (demo). */
export interface Ranking {
  entries: { position: number; name: string; xp: number; you: boolean; demo: boolean }[]
  note: string
}

/** GET /notifications: always with a CTA. */
export interface AppNotification extends Recommendation {
  read: boolean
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
  cancelled: boolean
  /** Días que faltan para el próximo cobro. Opcional: el backend real puede no mandarlo. */
  nextChargeInDays?: number
}

export interface Status {
  paused: boolean
}

/** One line of the monthly pets debate. */
export interface Settings {
  name: string
  belotag: string
  /** Always true: the server rejects turning it off. */
  requireApproval: boolean
  /** Server caps for all pets together. */
  maxPerMove: number
  maxPerDay: number
  /** Racha quincenal (gamificación sana). Opcional: el backend aún no la manda. */
  streakQuincenas?: number
  streakDaysLeft?: number
  streakXp?: number
  /** El reporte mensual llega por WhatsApp (solo el resumen). */
  whatsappReports?: boolean
  /** Avisar cuando 1 USD baje de `fxAlertThreshold` en moneda local. Solo avisa: nunca convierte. */
  fxAlertEnabled?: boolean
  fxAlertThreshold?: number
  /** Depósitos automáticos: encenderlos es tu aprobación para esa regla, dentro de los topes del servidor. */
  autoDepositImpuestos?: boolean
  autoDepositRindiendo?: boolean
  /** Número para avisos por WhatsApp (+ y dígitos). */
  whatsappPhone?: string
}

/** Una misión del referido: la completa tu amigo para que Belo te pague el referido. */
export interface ReferralMission {
  id: string
  title: string
  done: boolean
}

/** GET /referral: programa de referidos de Belo (simulado). Tú ganas USDT 3 por amigo, tu amigo USDT 5. */
export interface Referral {
  code: string
  referrerReward: number
  referredReward: number
  invited: number
  earned: number
  missions: ReferralMission[]
}

/** Live transcription session: a single-use token (expires in `expiresIn` s) for Buildsol's WebSocket. */
export interface VoiceSession {
  token: string
  url: string
  expiresIn: number
  maxSeconds: number
  /** Audio goes as PCM16 little-endian, mono, at this rate. */
  sampleRate: number
}

/** Belo Bot's answer to one spoken (or typed) turn. Voice never approves: proposals show as cards. */
export interface VoiceTurn {
  replyText: string
  proposals: Proposal[]
  intent: string
}

/** POST /rules/parse: "Así entendí tu regla". No guarda nada hasta que la persona confirma. */
export interface ParsedRule {
  understood: string | null
  update: RuleUpdate | null
  notes: string[]
  source: 'llm' | 'palabras-clave'
}

/** GET /rules/:petType/simulate: la regla actual sobre el último mes. */
export interface RuleSimulation {
  petType: 'taxie' | 'piggie' | 'spike'
  payments: number
  amount: number
  yearlyEarnings: number | null
  text: string
}

/** GET /today: "Hoy puedes gastar $X". */
export interface Today {
  canSpendToday: number
  daysToNextIncome: number
  free: number
  pendingBills: { id: string; name: string; amount: number; dueInDays: number }[]
}

export interface ConvertRoute {
  label: string
  steps: string[]
  received: number
  feeUsd: number
}

/** GET /wallet/convert/quote: dos rutas comparadas y la elegida. */
export interface ConvertQuote {
  amount: number
  to: string
  chosen: ConvertRoute
  other: ConvertRoute
  saved: number
}

/** Un permiso dado o quitado a un pet. */
export interface PermissionChange {
  id: string
  petType: PetType
  tool: string
  action: 'granted' | 'revoked'
  at: string
}

/** GET /streak: quincenas seguidas separando impuestos o ahorrando. */
export interface Streak {
  current: number
  best: number
  nextDeadline: string
  daysLeft: number
  doneThisQuincena: boolean
  xp: number
}

/** GET /achievements: una insignia por un hábito sano (nunca por montos). */
export interface Achievement {
  id: string
  title: string
  description: string
  unlocked: boolean
  unlockedAt: string | null
  progress: { current: number; target: number } | null
}

/** GET /report/monthly: totales calculados por código y el debate de los pets sobre ellos. */
export interface MonthlyReport {
  period: string
  totals: {
    in: number
    out: number
    taxesSaved: number
    yieldMoved: number
    yieldEarnedEstimate: number
    subscriptionsSaved: number
  }
  debate: { petType: 'taxie' | 'piggie' | 'spike'; line: string }[]
  highlights: string[]
  source: 'llm' | 'plantilla'
}

/** GET /report/weekly: the 7-day report plus 3 recommendations (weekly coach). */
export interface WeeklyReport extends MonthlyReport {
  recommendations: Recommendation[]
}
