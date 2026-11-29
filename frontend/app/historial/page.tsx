'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/common'
import { DecisionsList } from '@/features/history/decisions-list'
import { HistoryList } from '@/features/history/history-list'
import { HistoryTable } from '@/features/history/history-table'
import { cn } from '@/lib/utils'

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'piggie', label: 'Piggie' },
  { id: 'spike', label: 'Spike' },
  { id: 'taxie', label: 'Taxie' },
  { id: 'pulpi', label: 'Pulpi' },
  { id: 'belo', label: 'Belo Bot' },
  { id: 'user', label: 'Tú' },
] as const

export default function HistoryPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('todos')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Historial explicado" subtitle="Cada movimiento con su por qué: quién, qué regla y cuánto." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por pet">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/60',
              filter === f.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-tile',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      {/* Table on md+, card list on mobile where 6 columns don't fit. */}
      <div className="hidden md:block">
        <HistoryTable filter={filter} />
      </div>
      <div className="md:hidden">
        <HistoryList filter={filter} />
      </div>
      <DecisionsList />
    </div>
  )
}
