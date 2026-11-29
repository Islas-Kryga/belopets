'use client'

import { ChevronDown, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useSubscriptions } from '@/core/hooks/use-belopets'
import { formatUSD } from '@/core/format'
import type { Subscription } from '@/core/types'
import { Card, Chip } from '@/components/common'

/** Alerta cuando el cobro está cerca (7 días o menos) y el servicio lleva más de 30 días sin usarse. */
function isAlert(sub: Subscription) {
  const days = sub.nextChargeInDays ?? Infinity
  return days <= 7 && sub.daysSinceLastUse > 30
}

function Row({ sub }: { sub: Subscription }) {
  const alert = isAlert(sub)
  const days = sub.nextChargeInDays ?? null
  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate font-medium">{sub.name}</p>
        <p className="text-amount shrink-0">{formatUSD(sub.amount)} al mes</p>
      </div>
      <p className="text-xs text-muted-foreground">
        {days !== null
          ? `Se cobra en ${days} ${days === 1 ? 'día' : 'días'}`
          : 'Próximo cobro sin fecha'}
        {` · Sin uso hace ${sub.daysSinceLastUse} ${sub.daysSinceLastUse === 1 ? 'día' : 'días'}`}
      </p>
      {alert ? (
        <div className="flex flex-col items-start gap-1.5">
          <Chip tone="pending" icon={<TriangleAlert aria-hidden />}>
            Se cobra en {days} días y no la usas desde hace {sub.daysSinceLastUse} días
          </Chip>
          <p className="text-xs font-medium text-warning">
            Spike te propone cancelarla o congelarla para aprobar en Inicio.
          </p>
        </div>
      ) : null}
    </div>
  )
}

/** "Próximos cobros": qué se cobra pronto y qué conviene revisar antes de que te cobren. Solo lectura. */
export function UpcomingCharges() {
  const { data: subscriptions = [] } = useSubscriptions()
  const sorted = [...subscriptions].sort(
    (a, b) => (a.nextChargeInDays ?? Infinity) - (b.nextChargeInDays ?? Infinity),
  )
  const [open, setOpen] = useState(false)
  if (!sorted.length) return null

  return (
    <section id="proximos-cobros" aria-label="Próximos cobros" className="flex scroll-mt-24 flex-col gap-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-tile px-4 py-3.5 text-left outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-base font-semibold">Próximos cobros</span>
          <span className="shrink-0 rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
            {sorted.length}
          </span>
        </span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open ? (
        <>
      <Card padding="none" className="overflow-hidden">
        {sorted.map((sub) => (
          <Row key={sub.id} sub={sub} />
        ))}
      </Card>
        </>
      ) : null}
    </section>
  )
}
