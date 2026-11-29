'use client'

import { useCallback } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { api, fetcher } from '@/core/api'
import type { Box, CustomPet, DailyChallenge, FxQuote, Mission, Movement, Pet, PetTool, Proposal, Referral, RuleSet, Settings, Status, Subscription } from '@/core/types'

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
export const useReferral = () => useSWR<Referral>('/referral', fetcher)
export const useDailyChallenge = () => useSWR<DailyChallenge>('/daily-challenge', fetcher)
export const useMissions = () => useSWR<Mission[]>('/missions', fetcher)
export const useFxQuote = () => useSWR<FxQuote>('/fx/quote', fetcher)

export function useTotalBalance() {
  const { data } = useBoxes()
  return (data ?? []).reduce((sum, b) => sum + b.amount, 0)
}

export function usePendingCount() {
  const { data } = useProposals()
  return (data ?? []).filter((p) => p.status === 'pending').length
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
