'use client'

import { AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { ApprovalCard } from '@/features/approvals/approval-card'
import { api, useAction, usePets, useProposals, useStatus } from '@/core/hooks/use-belopets'
import { useNow } from '@/core/hooks/use-now'
import { UNDO_WINDOW_MS } from '@/core/config'
import type { ProposalWithBoxes } from '@/core/types'
import { EmptyState, SectionHeader } from '@/components/common'

export function PendingProposals() {
  const { data: proposals = [] } = useProposals()
  const { data: pets = [] } = usePets()
  const { data: status } = useStatus()
  const run = useAction()
  const { mutate } = useSWRConfig()
  // Approve / undo already return the updated boxes: show them at once, then everything revalidates.
  const showBoxes = ({ boxes }: ProposalWithBoxes) => mutate('/boxes', boxes, { revalidate: false })
  const now = useNow()

  // Pending cards, plus approved ones while their "Deshacer" window is open.
  const visible = proposals
    .filter(
      (p) =>
        p.status === 'pending' ||
        (p.status === 'approved' && p.approvedAt && now - new Date(p.approvedAt).getTime() < UNDO_WINDOW_MS),
    )
    .sort((a, b) => a.order - b.order)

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
                onApprove={() => act(() => api.approve(p.id).then(showBoxes))}
                onReject={() => act(() => api.reject(p.id), 'Rechazado. No se movió nada.')}
                onUndo={() => act(() => api.undo(p.id).then(showBoxes), 'Deshecho. Todo volvió a como estaba.')}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
