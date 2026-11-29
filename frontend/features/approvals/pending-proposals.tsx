'use client'

import { AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { ApprovalCard } from '@/features/approvals/approval-card'
import { api, mergeProposals, useAction, usePets, useProposals, useStatus } from '@/core/hooks/use-belopets'
import { useNow } from '@/core/hooks/use-now'
import { UNDO_WINDOW_MS } from '@/core/config'
import type { Proposal, ProposalWithBoxes } from '@/core/types'
import { Button } from '@/components/ui/button'
import { Card, EmptyState, SectionHeader } from '@/components/common'

export function PendingProposals({ compact = false, summary = false }: { compact?: boolean; summary?: boolean } = {}) {
  const { data: proposals = [] } = useProposals()
  const { data: pets = [] } = usePets()
  const { data: status } = useStatus()
  const run = useAction()
  const { mutate } = useSWRConfig()
  // The answer already has the resolved proposal (and boxes): show it at once, then everything revalidates.
  const putProposal = (p: Proposal) => mutate('/proposals', (prev: Proposal[] = []) => mergeProposals(prev, [p]), { revalidate: false })
  const showBoxes = ({ boxes, ...proposal }: ProposalWithBoxes) => {
    void putProposal(proposal)
    return mutate('/boxes', boxes, { revalidate: false })
  }
  const now = useNow()
  const router = useRouter()

  // Pending cards, plus approved ones while their "Deshacer" window is open.
  const visible = proposals
    .filter(
      (p) =>
        p.status === 'pending' ||
        (p.status === 'approved' && p.approvedAt && now - new Date(p.approvedAt).getTime() < UNDO_WINDOW_MS),
    )
    .sort((a, b) => a.order - b.order)

  // Resumen para Inicio: cuántas esperan y un botón al Chat.
  // Las tarjetas completas viven solo en el Chat, para no duplicar.
  if (summary) {
    const pending = proposals.filter((p) => p.status === 'pending')
    if (pending.length === 0) return null
    return (
      <section aria-labelledby="por-aprobar-title">
        <Card as="section" padding="lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 id="por-aprobar-title" className="text-lg font-semibold">
                Por aprobar
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {pending.length} {pending.length === 1 ? 'propuesta espera' : 'propuestas esperan'} tu sí.
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {pending.slice(0, 2).map((p) => (
                  <li key={p.id} className="truncate text-sm font-medium">
                    · {p.title}
                  </li>
                ))}
                {pending.length > 2 ? (
                  <li className="text-sm text-muted-foreground">Y {pending.length - 2} más…</li>
                ) : null}
              </ul>
            </div>
            <Button type="button" onClick={() => router.push('/chat')} className="shrink-0">
              Revisar en el Chat
            </Button>
          </div>
        </Card>
      </section>
    )
  }

  const act = (fn: () => Promise<unknown>, ok?: string) =>
    run(async () => {
      try {
        await fn()
        if (ok) toast.success(ok)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Algo salió mal.')
      }
    })

  return (
    <section id="por-aprobar" aria-labelledby="por-aprobar-title" className="scroll-mt-24">
      <SectionHeader
        id="por-aprobar-title"
        title="Por aprobar"
        aside={
          <span className="text-sm text-muted-foreground">
            {proposals.filter((p) => p.status === 'pending').length} pendientes
          </span>
        }
      />
      {visible.length === 0 ? (
<EmptyState>Nada por aprobar. Tus pets te avisarán cuando tengan algo.</EmptyState>
      ) : (
        <div className="flex flex-col gap-4">
          <AnimatePresence mode="popLayout">
            {visible.map((p) => (
              <ApprovalCard
                key={p.id}
                proposal={p}
                now={now}
                paused={Boolean(status?.paused)}
                petEnabled={pets.find((pet) => pet.type === p.petType)?.enabled ?? true}
                compact={compact}
                onApprove={() => act(() => api.approve(p.id).then(showBoxes))}
                onReject={() => act(() => api.reject(p.id).then(putProposal), 'Rechazado. No se movió nada.')}
                onUndo={() => act(() => api.undo(p.id).then(showBoxes), 'Deshecho. Todo volvió a como estaba.')}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
