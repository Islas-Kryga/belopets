'use client'

import { TriangleAlert } from 'lucide-react'
import { useSubscriptions } from '@/core/hooks/use-belopets'
import { formatUSD } from '@/core/format'
import type { Subscription } from '@/core/types'
import { Card, Chip, SectionHeader } from '@/components/common'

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
  if (!sorted.length) return null

  return (
    <section id="proximos-cobros" aria-labelledby="proximos-cobros-title" className="flex scroll-mt-24 flex-col gap-3">
      <SectionHeader
        id="proximos-cobros-title"
        title="Próximos cobros"
        action={{ href: '/pets', label: 'Ver todas' }}
      />
      <Card padding="none" className="overflow-hidden">
        {sorted.map((sub) => (
          <Row key={sub.id} sub={sub} />
        ))}
      </Card>
    </section>
  )
}
