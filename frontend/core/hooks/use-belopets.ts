'use client'

import { useCallback, useEffect } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { api, fetcher } from '@/core/api'
import type {
  Achievement,
  MonthlyReport,
  AppNotification,
  Fx,
  MemoryFact,
  Missions,
  PetMood,
  Ranking,
  Recommendation,
  Referral,
  WeeklyReport,
  Streak,
  Box,
  CustomPet,
  Movement,
  PermissionChange,
  Pet,
  PetTool,
  PetType,
  Proposal,
  RuleSet,
  Settings,
  SkippedDecision,
  Status,
  Subscription,
  Today,
} from '@/core/types'

export const usePets = () => useSWR<Pet[]>('/pets', fetcher)
export const useCustomPets = () => useSWR<CustomPet[]>('/custom-pets', fetcher)
export const useTools = () => useSWR<PetTool[]>('/tools', fetcher)
export const useRules = () => useSWR<RuleSet>('/rules', fetcher)
export const useProposals = () => useSWR<Proposal[]>('/proposals', fetcher)
export const useMovements = () => useSWR<Movement[]>('/movements', fetcher)
export const useBoxes = () => useSWR<Box[]>('/boxes', fetcher)
export const useSubscriptions = () => useSWR<Subscription[]>('/subscriptions', fetcher)
export const useStatus = () => useSWR<Status>('/status', fetcher)
export const useSettings = () => useSWR<Settings>('/settings', fetcher)
export const useToday = () => useSWR<Today>('/today', fetcher)
export const useStreak = () => useSWR<Streak>('/streak', fetcher)
export const useAchievements = () => useSWR<Achievement[]>('/achievements', fetcher)
export const useMonthlyReport = () => useSWR<MonthlyReport>('/report/monthly', fetcher)
/** Only fetched when the weekly tab is open: opening it is the "coach" habit. */
export const useWeeklyReport = (enabled = true) => useSWR<WeeklyReport>(enabled ? '/report/weekly' : null, fetcher)
export const useFx = () => useSWR<Fx>('/fx', fetcher)
/** `vista`: the /memoria screen, the only read that counts as the "memoria" habit. */
export const MEMORY_PAGE_KEY = '/memory?vista=1'
export const useMemory = (vista = false) => useSWR<MemoryFact[]>(vista ? MEMORY_PAGE_KEY : '/memory', fetcher)
export const useMissions = () => useSWR<Missions>('/missions', fetcher)
export const useMoods = () => useSWR<PetMood[]>('/moods', fetcher)
export const useRanking = () => useSWR<Ranking>('/ranking', fetcher)
export const useRecommendations = () => useSWR<Recommendation[]>('/recommendations', fetcher)
export const useNotifications = () => useSWR<AppNotification[]>('/notifications', fetcher, { refreshInterval: 15_000 })
export const useDecisions = () => useSWR<SkippedDecision[]>('/decisions', fetcher)
export const usePermissionLog = (tipo: PetType) => useSWR<PermissionChange[]>(`/pets/${tipo}/permissions`, fetcher)
export const useReferral = () => useSWR<Referral>('/referral', fetcher)

export function useTotalBalance() {
  const { data } = useBoxes()
  return (data ?? []).reduce((sum, b) => sum + b.amount, 0)
}

export function usePendingCount() {
  const { data } = useProposals()
  return (data ?? []).filter((p) => p.status === 'pending').length
}

/** Newest `updatedAt` seen: the `?since=` cursor (ISO strings in UTC compare as text). */
export const latestUpdate = (list: Proposal[]) => list.reduce((max, p) => (p.updatedAt > max ? p.updatedAt : max), '')

/** Replaces changed proposals by id and appends new ones, in the backend's order (arrival, then priority). */
export function mergeProposals(prev: Proposal[], changed: Proposal[]): Proposal[] {
  const byId = new Map(prev.map((p) => [p.id, p]))
  for (const p of changed) byId.set(p.id, p)
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.order - b.order)
}

/**
 * Polls `GET /proposals?since=` every 2.5 s so proposals made or resolved elsewhere (another
 * device, Belo Bot) show up without reloading. Only what changed comes back; when something did,
 * boxes, movements and decisions are revalidated too. Mount once.
 */
export function useProposalPolling(intervalMs = 2500) {
  const { mutate, cache } = useSWRConfig()
  useEffect(() => {
    let busy = false
    const tick = async () => {
      if (busy || document.hidden) return
      busy = true
      try {
        const current = (cache.get('/proposals')?.data as Proposal[] | undefined) ?? []
        const since = latestUpdate(current)
        const changed = await api.getProposals(since || undefined)
        if (!since) {
          await mutate('/proposals', changed, { revalidate: false })
        } else if (changed.length) {
          await mutate('/proposals', (prev: Proposal[] = []) => mergeProposals(prev, changed), { revalidate: false })
          await mutate((key) => key === '/boxes' || key === '/movements' || key === '/decisions')
        }
      } catch {
        // ponytail: a failed poll just waits for the next tick; the screens show their own errors.
      } finally {
        busy = false
      }
    }
    const id = setInterval(tick, intervalMs)
    return () => clearInterval(id)
  }, [cache, mutate, intervalMs])
}

/** Wraps a mutation so every resource is revalidated afterwards. */
export function useAction() {
  const { mutate } = useSWRConfig()
  return useCallback(
    async <T,>(fn: () => Promise<T>) => {
      try {
        return await fn()
      } finally {
        await mutate((key) => typeof key === 'string' && key.startsWith('/'))
      }
    },
    [mutate],
  )
}

export { api }
