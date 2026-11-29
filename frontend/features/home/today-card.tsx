'use client'

import { Card, McpBadge } from '@/components/common'
import { formatUSD } from '@/core/format'
import { useToday } from '@/core/hooks/use-belopets'

/** Top of Cartera: what you can spend today without touching what is already committed. Math by the server. */
export function TodayCard() {
  const { data } = useToday()
  if (!data) return null
  const bills = data.pendingBills
  const reserved = bills.reduce((s, b) => s + b.amount, 0)
  const days = data.daysToNextIncome

  return (
    <Card as="section" aria-labelledby="hoy-title" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="hoy-title" className="text-sm font-semibold text-muted-foreground">
          Hoy puedes gastar
        </h2>
        <McpBadge />
      </div>
      <p className="text-amount text-3xl font-bold tabular-nums">{formatUSD(data.canSpendToday)}</p>
      <p className="text-sm text-muted-foreground">
        {days === 1 ? 'Tu próximo pago llega mañana.' : `Faltan ${days} días para tu próximo pago.`}{' '}
        {bills.length
          ? `Ya descontamos ${formatUSD(reserved)} de ${bills.map((b) => b.name).join(', ')}, que se cobra antes.`
          : 'No tienes cobros fijos antes de esa fecha.'}
      </p>
    </Card>
  )
}
