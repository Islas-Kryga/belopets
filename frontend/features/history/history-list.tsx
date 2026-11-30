'use client'

import { HistoryItem } from '@/features/history/history-item'
import { groupConsecutiveMovements } from '@/features/history/group-movements'
import { useMovements } from '@/core/hooks/use-belopets'
import type { ActorType } from '@/core/types'
import { Card, EmptyState, SectionHeader } from '@/components/common'

export function HistoryList({ limit, filter }: { limit?: number; filter?: ActorType | 'todos' }) {
  const { data: movements, isLoading } = useMovements()
  const filtered = filter && filter !== 'todos' ? (movements ?? []).filter((m) => m.actor === filter) : (movements ?? [])
  const grouped = groupConsecutiveMovements(filtered)
  const items = limit ? grouped.slice(0, limit) : grouped

  return (
    <section aria-labelledby="historial-title">
      {limit ? (
        <SectionHeader id="historial-title" title="Historial explicado" action={{ href: '/historial', label: 'Ver todo' }} />
      ) : (
        <h2 id="historial-title" className="sr-only">
          Movimientos
        </h2>
      )}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando tus movimientos…</p>
      ) : items.length === 0 ? (
        <EmptyState>Todavía no hay movimientos.</EmptyState>
      ) : (
        <Card as="ul" className="md:p-5">
          {items.map(({ movement, count }) => (
            <HistoryItem key={movement.id} movement={movement} count={count} />
          ))}
        </Card>
      )}
    </section>
  )
}
