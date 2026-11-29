'use client'

import { Bug, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useSubscriptions } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { PET_COLORS } from '@/core/pets'
import { Card, Chip } from '@/components/common'

/** Un cobro recurrente es "gasto hormiga" cuando cuesta menos de $10 al mes. */
const ANT_MAX = 10

/** "Gastos hormiga": Spike junta los cobros recurrentes chiquitos en un solo total. */
export function AntExpenses() {
  const { data: subscriptions = [] } = useSubscriptions()
  const ants = subscriptions
    .filter((s) => s.amount < ANT_MAX && s.chargesThisMonth > 0)
    .sort((a, b) => b.daysSinceLastUse - a.daysSinceLastUse)
  const [open, setOpen] = useState(false)
  if (ants.length === 0) return null
  const total = ants.reduce((sum, s) => sum + s.amount, 0)

  return (
    <section aria-label="Gastos hormiga">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-tile px-4 py-3.5 text-left outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-base font-semibold">Gastos hormiga</span>
          <span className="shrink-0 rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
            {formatUSDShort(total)} al mes
          </span>
        </span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open ? (
        <>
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
        </>
      ) : null}
    </section>
  )
}
