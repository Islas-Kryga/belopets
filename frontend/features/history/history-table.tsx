'use client'

import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Card, Chip, EmptyState, IconTile } from '@/components/common'
import { formatTime, formatUSD } from '@/core/format'
import { useMovements } from '@/core/hooks/use-belopets'
import type { ActorType, Movement } from '@/core/types'
import { isPetActor, PetTag } from '@/features/history/pet-tag'
import { groupConsecutiveMovements } from '@/features/history/group-movements'
import { cn } from '@/lib/utils'

const STATUS: Record<Movement['status'], { label: string; tone: 'success' | 'neutral' | 'danger' }> = {
  done: { label: 'Hecho', tone: 'success' },
  undone: { label: 'Deshecho', tone: 'neutral' },
  rejected: { label: 'Rechazado', tone: 'danger' },
}

function Amount({ m }: { m: Movement }) {
  if (m.amount === 0) return <span className="text-tertiary">—</span>
  const inactive = m.status !== 'done'
  const sign = m.direction === 'in' ? '+' : m.direction === 'out' ? '−' : ''
  return (
    <span
      className={cn(
        'font-bold tabular-nums',
        m.direction === 'in' && !inactive ? 'text-positive' : 'text-foreground',
        inactive && 'text-muted-foreground line-through',
      )}
    >
      {sign}
      {formatUSD(m.amount)}
    </span>
  )
}

/** Full audit table for Historial (md and up). */
export function HistoryTable({ filter = 'todos' }: { filter?: ActorType | 'todos' }) {
  const { data: movements, isLoading } = useMovements()
  const all = filter === 'todos' ? (movements ?? []) : (movements ?? []).filter((m) => m.actor === filter)
  const rows = groupConsecutiveMovements(all)

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando tus movimientos…</p>
  if (rows.length === 0) return <EmptyState>No hay movimientos con este filtro.</EmptyState>

  return (
    <Card padding="none" className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <caption className="sr-only">Transacciones con quién las hizo, por qué y su estado</caption>
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            {['Fecha', 'Movimiento', 'Quién', 'Por qué', 'Estado'].map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Monto (USDT)
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(({ movement: m, count }) => (
            <tr key={m.id} className="align-top transition-colors hover:bg-tile/40">
              <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                <time dateTime={m.createdAt} suppressHydrationWarning>
                  {formatTime(m.createdAt)}
                </time>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2.5">
                  {isPetActor(m.actor) ? (
                    <IconTile icon={m.actor} size="sm" className="size-8 rounded-full p-1" />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tile">
                      {m.direction === 'in' ? (
                        <ArrowDownLeft className="size-4 text-positive" aria-hidden />
                      ) : (
                        <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden />
                      )}
                    </span>
                  )}
                  <span className="font-medium">
                    {m.title.replace(/ · (Rechazado|Deshecho) por ti$/, '')}
                    {count > 1 ? (
                      <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-semibold text-primary">×{count}</span>
                    ) : null}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {isPetActor(m.actor) ? <PetTag actor={m.actor} /> : <span className="text-muted-foreground">Tú</span>}
              </td>
              <td className="max-w-[320px] px-4 py-3 text-muted-foreground text-pretty">{m.why}</td>
              <td className="px-4 py-3">
                <Chip tone={STATUS[m.status].tone} size="sm">
                  {STATUS[m.status].label}
                </Chip>
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <Amount m={m} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
