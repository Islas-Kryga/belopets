'use client'

import { motion } from 'framer-motion'
import { formatTime, formatUSD } from '@/core/format'
import type { Movement } from '@/core/types'
import { cn } from '@/lib/utils'
import { IconTile } from '@/components/common'

export function HistoryItem({ movement, count = 1 }: { movement: Movement; count?: number }) {
  const inactive = movement.status !== 'done'
  const amountText =
    movement.amount === 0
      ? null
      : movement.direction === 'in'
        ? `+${formatUSD(movement.amount)}`
        : formatUSD(movement.amount)

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      className="relative flex gap-3 border-b border-border py-4 first:pt-0 last:border-0 last:pb-0"
    >
      <IconTile icon={movement.actor} size="sm" className={cn(inactive && 'opacity-60')} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <p className={cn('font-medium', inactive && 'text-muted-foreground')}>
            {movement.title}
            {count > 1 ? (
              <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-semibold text-primary">×{count}</span>
            ) : null}
            {movement.status === 'undone' ? (
              <span className="ml-2 rounded-full bg-elevated px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                Deshecho por ti
              </span>
            ) : null}
          </p>
          {amountText ? (
            <span
              className={cn(
                'shrink-0 font-bold tabular-nums',
                movement.direction === 'in' && movement.status === 'done' ? 'text-positive' : 'text-foreground',
                inactive && 'text-muted-foreground line-through',
              )}
            >
              {amountText}
              {movement.direction === 'in' ? ' USDT' : ''}
            </span>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground text-pretty">
          <span className="font-medium text-foreground/80">Por qué: </span>
          {movement.why}
        </p>
        <time className="text-xs text-tertiary" dateTime={movement.createdAt} suppressHydrationWarning>
          {formatTime(movement.createdAt)}
        </time>
      </div>
    </motion.li>
  )
}
