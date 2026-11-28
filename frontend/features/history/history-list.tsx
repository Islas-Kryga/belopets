'use client'

import { HistoryItem } from '@/features/history/history-item'
import { useMovements } from '@/core/hooks/use-belopets'
import type { ActorType } from '@/core/types'
import { Card, EmptyState, SectionHeader } from '@/components/common'

export function HistoryList({ limit, filter }: { limit?: number; filter?: ActorType | 'todos' }) {
  const { data: movements = [] } = useMovements()
  const filtered = filter && filter !== 'todos' ? movements.filter((m) => m.actor === filter) : movements
  const items = limit ? filtered.slice(0, limit) : filtered

  return (
    <section aria-labelledby="historial-title">
      {limit ? (
        <SectionHeader id="historial-title" title="Historial explicado" action={{ href: '/historial', label: 'Ver todo' }} />
      ) : (
        <h2 id="historial-title" className="sr-only">
          Movimientos
        </h2>
      )}
      {items.length === 0 ? (
<EmptyState>Todavía no hay movimientos.</EmptyState>
      ) : (
        <Card as="ul" className="md:p-5">
          {items.map((m) => (
            <HistoryItem key={m.id} movement={m} />
          ))}
        </Card>
      )}
    </section>
  )
}
