'use client'

import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { Card, EmptyState, IconTile, SectionHeader } from '@/components/common'
import { formatTime, formatUSD } from '@/core/format'
import { useMovements } from '@/core/hooks/use-belopets'
import { isPetActor, PetTag } from '@/features/history/pet-tag'
import type { Movement } from '@/core/types'
import { cn } from '@/lib/utils'

const FRESH_MS = 2 * 60 * 1000

function Row({ m }: { m: Movement }) {
  const isPet = isPetActor(m.actor)
  const inactive = m.status !== 'done'
  const fresh = isPet && Date.now() - new Date(m.createdAt).getTime() < FRESH_MS
  const sign = m.direction === 'in' ? '+' : m.direction === 'out' ? '−' : ''

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex items-center gap-3 px-4 py-3.5', fresh && 'bg-brand/15')}
    >
      {isPet ? (
        <IconTile icon={m.actor} size="md" className={cn('rounded-full', inactive && 'opacity-60')} />
      ) : (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-tile text-muted-foreground">
          {m.direction === 'in' ? <ArrowDownLeft className="size-5 text-positive" aria-hidden /> : <ArrowUpRight className="size-5" aria-hidden />}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={cn('truncate font-medium', inactive && 'text-muted-foreground line-through')}>{m.title}</p>
        <p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          {isPet ? (
            <PetTag actor={m.actor} />
          ) : null}
          <span className="truncate">{m.status === 'undone' ? 'Deshecho por ti' : m.why}</span>
        </p>
      </div>
      <div className="shrink-0 text-right">
        {m.amount > 0 ? (
          <p
            className={cn(
              'font-bold tabular-nums',
              m.direction === 'in' && !inactive ? 'text-positive' : 'text-foreground',
              inactive && 'text-muted-foreground line-through',
            )}
          >
            {sign}
            {formatUSD(m.amount)}
          </p>
        ) : null}
        <time className="text-xs text-tertiary" dateTime={m.createdAt} suppressHydrationWarning>
          {formatTime(m.createdAt)}
        </time>
      </div>
    </motion.li>
  )
}

/** "Transacciones recientes": compact rows with the pet that did it. */
export function RecentTransactions({ limit = 5 }: { limit?: number }) {
  const { data: movements = [] } = useMovements()
  const items = movements.slice(0, limit)

  return (
    <section aria-labelledby="recientes-title">
      <SectionHeader id="recientes-title" title="Transacciones recientes" action={{ href: '/historial', label: 'Ver auditoría' }} />
      {items.length === 0 ? (
        <EmptyState>Todavía no hay movimientos.</EmptyState>
      ) : (
        <Card as="ul" padding="none" className="divide-y divide-border overflow-hidden">
          {items.map((m) => (
            <Row key={m.id} m={m} />
          ))}
        </Card>
      )}
    </section>
  )
}
