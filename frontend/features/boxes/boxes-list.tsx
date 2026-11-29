'use client'

import { TrendingUp } from 'lucide-react'
import { useBoxes } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES, PET_COLORS } from '@/core/pets'
import type { Box, BoxId } from '@/core/types'
import { AnimatedAmount, Card, IconTile, Overline } from '@/components/common'

const BAR_COLOR: Record<BoxId, string> = {
  disponible: 'var(--primary)',
  impuestos: PET_COLORS.taxie,
  rendimiento: PET_COLORS.piggie,
}

function BoxCard({ box, total }: { box: Box; total: number }) {
  const pct = total > 0 ? Math.round((box.amount / total) * 100) : 0
  return (
    <Card padding="md" className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <IconTile icon={box.petType ?? 'money'} size="md" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{box.name}</p>
          <p className="text-sm text-muted-foreground">
            {box.petType ? `La cuida ${ACTOR_NAMES[box.petType]}` : 'Plata libre para usar'}
          </p>
        </div>
        <AnimatedAmount value={box.amount} format={formatUSDShort} className="text-lg" />
      </div>
      {box.id === 'rendimiento' && box.amount > 0 ? (
        <p className="flex items-center gap-1 text-xs font-medium text-primary">
          <TrendingUp className="size-3" aria-hidden />≈ {formatUSDShort(Math.round(box.amount * 0.04))} al año · estimación
        </p>
      ) : box.note ? (
        <p className="text-xs text-muted-foreground">{box.note}</p>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-tile" role="img" aria-label={`${box.name}: ${pct}% de tu dinero`}>
        <div className="h-full transition-[width] duration-700" style={{ width: `${pct}%`, backgroundColor: BAR_COLOR[box.id] }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {pct}% de tu dinero · {box.group === 'disponible' ? 'Disponible' : 'Reservado'}
      </p>
    </Card>
  )
}

/** Todas las cajitas, agrupadas en Disponible y Reservado. */
export function BoxesList() {
  const { data: boxes = [] } = useBoxes()
  const total = boxes.reduce((s, b) => s + b.amount, 0)
  const free = boxes.filter((b) => b.group === 'disponible')
  const reserved = boxes.filter((b) => b.group === 'reservado')

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Cajitas disponibles" className="flex flex-col gap-3">
        <Overline>Disponible</Overline>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {free.map((b) => (
            <BoxCard key={b.id} box={b} total={total} />
          ))}
        </div>
      </section>
      <section aria-label="Cajitas reservadas" className="flex flex-col gap-3">
        <Overline>Reservado</Overline>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {reserved.map((b) => (
            <BoxCard key={b.id} box={b} total={total} />
          ))}
        </div>
      </section>
    </div>
  )
}
