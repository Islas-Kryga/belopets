import { accessToken } from '@/core/auth'
import { API_URL, USE_MOCK, USER_ID } from '@/core/config'
import { mockRequest } from '@/core/mock-data'

/** Con cuenta: el token manda (el backend ignora x-user-id). Sin cuenta: la demo. */
async function identity(): Promise<Record<string, string>> {
  const token = await accessToken()
  return token ? { Authorization: `Bearer ${token}` } : { 'x-user-id': USER_ID }
}
import type {
  Achievement,
  MonthlyReport,
  AppNotification,
  Fx,
  MemoryFact,
  Recommendation,
  WeeklyReport,
  Streak,
  Box,
  ConvertQuote,
  ParsedRule,
  PermissionChange,
  RuleSimulation,
  Today,
  CustomPet,
  NewCustomPet,
  PetMode,
  PetTool,
  Movement,
  Pet,
  PetType,
  Proposal,
  ProposalWithBoxes,
  Referral,
  RuleSet,
  RuleUpdate,
  Settings,
  SkippedDecision,
  Status,
  Subscription,
  VoiceSession,
  VoiceTurn,
} from '@/core/types'

/**
 * Single entry point for every backend call. When NEXT_PUBLIC_API_URL is set,
 * requests go to the real backend; otherwise they are answered by the
 * in-memory mock in `lib/mock-data.ts` using the same paths and shapes.
 */
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (USE_MOCK) return mockRequest<T>(method, path, body)

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(await identity()),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let message = 'Algo salió mal. Intenta de nuevo.'
    try {
      const data = await res.json()
      message = data.msg ?? data.detail ?? data.message ?? message
    } catch {}
    throw new Error(message)
  }
  return unwrap<T>(await res.json())
}

/** The backend wraps every answer in `{ code, data, msg }`; plain JSON passes through. */
function unwrap<T>(json: unknown): T {
  const isEnvelope =
    typeof json === 'object' && json !== null && 'data' in json && 'code' in json && 'msg' in json
  return (isEnvelope ? (json as { data: T }).data : json) as T
}

/**
 * Binary calls for the voice call (raw audio in, streamed audio/mpeg out). Voice needs the real
 * backend: in mock mode this throws and the call keeps going in text.
 */
async function rawRequest(path: string, init: RequestInit): Promise<Response> {
  if (USE_MOCK) throw new Error('La voz necesita el backend. Sigamos por texto.')
  const res = await fetch(`${API_URL}${path}`, { ...init, headers: { ...(await identity()), ...init.headers } })
  if (!res.ok) {
    let message = 'La voz no está disponible ahora. Sigamos por texto.'
    try {
      const data = await res.json()
      message = data.msg ?? message
    } catch {}
    throw new Error(message)
  }
  return res
}

export const fetcher = <T,>(path: string) => request<T>('GET', path)

export const api = {
  getPets: () => request<Pet[]>('GET', '/pets'),
  togglePet: (tipo: PetType) => request<Pet>('POST', `/pets/${tipo}/toggle`),
  updatePet: (tipo: PetType, data: { maxPerMove?: number; dailyCap?: number; mode?: PetMode; tools?: string[] }) =>
    request<Pet>('PATCH', `/pets/${tipo}`, data),
  getPermissionLog: (tipo: PetType) => request<PermissionChange[]>('GET', `/pets/${tipo}/permissions`),

  getTools: () => request<PetTool[]>('GET', '/tools'),
  getCustomPets: () => request<CustomPet[]>('GET', '/custom-pets'),
  createCustomPet: (data: NewCustomPet) => request<CustomPet>('POST', '/custom-pets', data),
  updateCustomPet: (id: string, data: Partial<NewCustomPet>) => request<CustomPet>('PATCH', `/custom-pets/${id}`, data),
  toggleCustomPet: (id: string) => request<CustomPet>('POST', `/custom-pets/${id}/toggle`),
  deleteCustomPet: (id: string) => request<{ ok: boolean }>('DELETE', `/custom-pets/${id}`),

  getRules: () => request<RuleSet>('GET', '/rules'),
  updateRules: (update: RuleUpdate) => request<RuleSet>('POST', '/rules', update),
  parseRule: (text: string) => request<ParsedRule>('POST', '/rules/parse', { text }),
  simulateRule: (petType: RuleSimulation['petType']) => request<RuleSimulation>('GET', `/rules/${petType}/simulate`),
  getToday: () => request<Today>('GET', '/today'),
  getStreak: () => request<Streak>('GET', '/streak'),
  getAchievements: () => request<Achievement[]>('GET', '/achievements'),
  getMonthlyReport: () => request<MonthlyReport>('GET', '/report/monthly'),
  getWeeklyReport: () => request<WeeklyReport>('GET', '/report/weekly'),
  getFx: () => request<Fx>('GET', '/fx'),
  getMemory: () => request<MemoryFact[]>('GET', '/memory'),
  forgetMemory: (id: string) => request<MemoryFact[]>('DELETE', `/memory/${encodeURIComponent(id)}`),
  getRecommendations: () => request<Recommendation[]>('GET', '/recommendations'),
  getNotifications: () => request<AppNotification[]>('GET', '/notifications'),
  markNotificationRead: (id: string) => request<AppNotification[]>('POST', `/notifications/${encodeURIComponent(id)}/read`),

  getProposals: (since?: string) =>
    request<Proposal[]>('GET', since ? `/proposals?since=${encodeURIComponent(since)}` : '/proposals'),
  approve: (id: string) => request<ProposalWithBoxes>('POST', `/proposals/${id}/approve`),
  reject: (id: string) => request<Proposal>('POST', `/proposals/${id}/reject`),
  undo: (id: string) => request<ProposalWithBoxes>('POST', `/proposals/${id}/undo`),
  getDecisions: () => request<SkippedDecision[]>('GET', '/decisions'),

  pauseAll: (paused: boolean) => request<Status>('POST', '/pause-all', { paused }),
  getStatus: () => request<Status>('GET', '/status'),

  getMovements: () => request<Movement[]>('GET', '/movements'),
  getBoxes: () => request<Box[]>('GET', '/boxes'),
  getSubscriptions: () => request<Subscription[]>('GET', '/subscriptions'),

  getSettings: () => request<Settings>('GET', '/settings'),
  updateSettings: (data: Partial<Pick<Settings, 'name' | 'requireApproval' | 'whatsappReports' | 'fxAlertEnabled' | 'fxAlertThreshold' | 'autoDepositImpuestos' | 'autoDepositRindiendo' | 'whatsappPhone'>>) => request<Settings>('PATCH', '/settings', data),

  getReferral: () => request<Referral>('GET', '/referral'),

  simulateIncome: () => request<{ ok: boolean }>('POST', '/simulate/income'),
  deposit: (amount: number) => request<Movement>('POST', '/wallet/deposit', { amount }),
  send: (to: string, amount: number) => request<Movement>('POST', '/wallet/send', { to, amount }),
  convert: (amount: number) => request<Movement>('POST', '/wallet/convert', { amount }),
  quoteConvert: (amount: number) => request<ConvertQuote | null>('GET', `/wallet/convert/quote?amount=${amount}`),

  voiceSession: () => request<VoiceSession>('POST', '/voice/session'),
  voiceTurn: (body: { text: string; sessionId?: string; approvedProposalId?: string; history?: { persona: string; pupi: string }[] }) =>
    request<VoiceTurn>('POST', '/voice/turn', body),
  voiceTranscribe: async (audio: Blob, idempotencyKey: string) => {
    const res = await rawRequest('/voice/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': audio.type || 'audio/webm', 'Idempotency-Key': idempotencyKey },
      body: audio,
    })
    return unwrap<{ text: string }>(await res.json())
  },
  /** Streams Belo Bot's AI-generated voice (audio/mpeg). Abort the signal to cut it (barge-in). */
  voiceSpeak: (text: string, signal: AbortSignal) =>
    rawRequest('/voice/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal,
    }),
}
