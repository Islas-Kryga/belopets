'use client'

import { useBoxes } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { PET_COLORS } from '@/core/pets'
import type { BoxId } from '@/core/types'
import { AnimatedAmount } from '@/components/common'

const BAR_COLOR: Record<BoxId, string> = {
  disponible: 'var(--primary)',
  impuestos: PET_COLORS.taxie,
  rendimiento: PET_COLORS.piggie,
}

/** Total en cajitas + distribución entre ellas, con el mismo patrón que el resumen de Inicio. */
export function BoxesSummary() {
  const { data: boxes = [] } = useBoxes()
  const total = boxes.reduce((s, b) => s + b.amount, 0) || 1

  return (
    <section aria-label="Resumen de cajitas" className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">Total en tus cajitas</p>
        <AnimatedAmount value={total} format={formatUSDShort} className="text-2xl" />
      </div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-tile" role="img" aria-label="Distribución entre cajitas">
        {boxes.map((b) => (
          <div
            key={b.id}
            className="h-full transition-[width] duration-700"
            style={{ width: `${(b.amount / total) * 100}%`, backgroundColor: BAR_COLOR[b.id] }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {boxes.map((b) => (
          <li key={b.id} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-2 rounded-full" style={{ backgroundColor: BAR_COLOR[b.id] }} aria-hidden />
            {b.name} · {Math.round((b.amount / total) * 100)}%
          </li>
        ))}
      </ul>
    </section>
  )
}
