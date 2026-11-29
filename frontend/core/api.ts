import { API_URL, USE_MOCK } from '@/core/config'
import { mockRequest } from '@/core/mock-data'
import type {
  Box,
  CustomPet,
  DailyChallenge,
  FxQuote,
  Mission,
  NewCustomPet,
  PetMode,
  PetTool,
  Movement,
  Pet,
  PetType,
  Proposal,
  Referral,
  RuleSet,
  RuleUpdate,
  Settings,
  Status,
  Subscription,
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
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let message = 'Algo salió mal. Intenta de nuevo.'
    try {
      const data = await res.json()
      message = data.detail ?? data.message ?? message
    } catch {}
    throw new Error(message)
  }
  return res.json() as Promise<T>
}

export const fetcher = <T,>(path: string) => request<T>('GET', path)

export const api = {
  getPets: () => request<Pet[]>('GET', '/pets'),
  togglePet: (tipo: PetType) => request<Pet>('POST', `/pets/${tipo}/toggle`),
  updatePet: (tipo: PetType, data: { maxPerMove?: number; mode?: PetMode }) => request<Pet>('PATCH', `/pets/${tipo}`, data),

  getTools: () => request<PetTool[]>('GET', '/tools'),
  getCustomPets: () => request<CustomPet[]>('GET', '/custom-pets'),
  createCustomPet: (data: NewCustomPet) => request<CustomPet>('POST', '/custom-pets', data),
  updateCustomPet: (id: string, data: Partial<NewCustomPet>) => request<CustomPet>('PATCH', `/custom-pets/${id}`, data),
  toggleCustomPet: (id: string) => request<CustomPet>('POST', `/custom-pets/${id}/toggle`),
  deleteCustomPet: (id: string) => request<{ ok: boolean }>('DELETE', `/custom-pets/${id}`),

  getRules: () => request<RuleSet>('GET', '/rules'),
  updateRules: (update: RuleUpdate) => request<RuleSet>('POST', '/rules', update),

  getProposals: () => request<Proposal[]>('GET', '/proposals'),
  approve: (id: string) => request<Proposal>('POST', `/proposals/${id}/approve`),
  reject: (id: string) => request<Proposal>('POST', `/proposals/${id}/reject`),
  undo: (id: string) => request<Proposal>('POST', `/proposals/${id}/undo`),

  pauseAll: (paused: boolean) => request<Status>('POST', '/pause-all', { paused }),
  getStatus: () => request<Status>('GET', '/status'),

  getMovements: () => request<Movement[]>('GET', '/movements'),
  getBoxes: () => request<Box[]>('GET', '/boxes'),
  getSubscriptions: () => request<Subscription[]>('GET', '/subscriptions'),

  getSettings: () => request<Settings>('GET', '/settings'),
  updateSettings: (data: Partial<Settings>) => request<Settings>('PATCH', '/settings', data),

  getReferral: () => request<Referral>('GET', '/referral'),
  getDailyChallenge: () => request<DailyChallenge>('GET', '/daily-challenge'),
  completeDailyChallenge: () => request<DailyChallenge>('POST', '/daily-challenge/complete'),
  getMissions: () => request<Mission[]>('GET', '/missions'),
  completeMission: (id: string) => request<Mission>('POST', `/missions/${id}/complete`),
  getFxQuote: () => request<FxQuote>('GET', '/fx/quote'),

  simulateIncome: () => request<{ ok: boolean }>('POST', '/simulate/income'),
  deposit: (amount: number) => request<Movement>('POST', '/wallet/deposit', { amount }),
  send: (to: string, amount: number) => request<Movement>('POST', '/wallet/send', { to, amount }),
  convert: (amount: number) => request<Movement>('POST', '/wallet/convert', { amount }),
}
