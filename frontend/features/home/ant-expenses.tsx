'use client'

import { Bug } from 'lucide-react'
import { useSubscriptions } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { PET_COLORS } from '@/core/pets'
import { Card, Chip, SectionHeader } from '@/components/common'

/** Un cobro recurrente es "gasto hormiga" cuando cuesta menos de $10 al mes. */
const ANT_MAX = 10

/** "Gastos hormiga": Spike junta los cobros recurrentes chiquitos en un solo total. */
export function AntExpenses() {
  const { data: subscriptions = [] } = useSubscriptions()
  const ants = subscriptions
    .filter((s) => s.amount < ANT_MAX && s.chargesThisMonth > 0)
    .sort((a, b) => b.daysSinceLastUse - a.daysSinceLastUse)
  if (ants.length === 0) return null
  const total = ants.reduce((sum, s) => sum + s.amount, 0)

  return (
    <section aria-labelledby="gastos-hormiga-title">
      <SectionHeader
        id="gastos-hormiga-title"
        title="Gastos hormiga"
        aside={<span className="text-sm font-medium text-foreground">{formatUSDShort(total)} al mes</span>}
      />
      <Card accent={PET_COLORS.spike}>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Bug className="mt-0.5 size-4 shrink-0 text-spike" aria-hidden />
          Son cobros chiquitos que parecen poco, pero juntos sí pesan. Spike los junta aquí.
        </p>
        <ul className="mt-3 flex flex-col divide-y divide-border">
          {ants.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{s.name}</p>
                <p className="text-xs text-muted-foreground">
                  {s.chargesThisMonth} {s.chargesThisMonth === 1 ? 'cobro' : 'cobros'} este mes
                </p>
              </div>
              {s.daysSinceLastUse >= 30 ? (
                <Chip tone="pending" size="sm">
                  Sin uso en {s.daysSinceLastUse} días
                </Chip>
              ) : null}
              <span className="text-sm font-medium whitespace-nowrap">{formatUSDShort(s.amount)} al mes</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Spike puede proponerte cancelar los que no usas para aprobar en Inicio.
        </p>
      </Card>
    </section>
  )
}
