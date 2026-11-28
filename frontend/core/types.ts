export type PetType = 'piggie' | 'spike' | 'taxie' | 'auditor'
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
  enabled: boolean
  locked: boolean
}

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

export interface Subscription {
  id: string
  name: string
  amount: number
  chargesThisMonth: number
  daysSinceLastUse: number
  duplicateFrozen: boolean
}

export interface Status {
  paused: boolean
}

export interface Settings {
  name: string
  belotag: string
}
