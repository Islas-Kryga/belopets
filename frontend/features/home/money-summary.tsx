'use client'

import { ChevronRight, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { useBoxes } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES, PET_COLORS } from '@/core/pets'
import type { Box } from '@/core/types'
import { AnimatedAmount, Card, IconTile, Overline } from '@/components/common'

const BAR_COLOR: Record<Box['id'], string> = {
  disponible: 'var(--primary)',
  impuestos: PET_COLORS.taxie,
  rendimiento: PET_COLORS.piggie,
}

function Row({ box }: { box: Box }) {
  return (
    <Link
      href="/historial"
      className="flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-tile/50 focus-visible:bg-tile/50"
    >
      <IconTile icon={box.petType ?? 'money'} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {box.name}
          {box.petType ? <span className="text-muted-foreground"> ({ACTOR_NAMES[box.petType]})</span> : null}
        </p>
        {box.id === 'rendimiento' && box.amount > 0 ? (
          <p className="flex items-center gap-1 text-xs font-medium text-primary">
            <TrendingUp className="size-3" aria-hidden />≈ {formatUSDShort(Math.round(box.amount * 0.04))} al año · estimación
          </p>
        ) : box.note ? (
          <p className="text-xs text-muted-foreground">{box.note}</p>
        ) : null}
      </div>
      <AnimatedAmount value={box.amount} className="text-base" />
      <ChevronRight className="size-4 text-tertiary" aria-hidden />
    </Link>
  )
}

/** "Resumen de tu dinero", styled like belo's "Mi dinero" screen. */
export function MoneySummary() {
  const { data: boxes = [] } = useBoxes()
  const total = boxes.reduce((s, b) => s + b.amount, 0) || 1
  const free = boxes.filter((b) => b.group === 'disponible')
  const reserved = boxes.filter((b) => b.group === 'reservado')

  return (
    <section aria-labelledby="resumen-title" className="flex flex-col gap-3">
      <h2 id="resumen-title" className="text-section">
        Resumen de tu dinero
      </h2>
      <Overline>Disponible</Overline>
      <Card padding="none" className="overflow-hidden">
        {free.map((b) => (
          <Row key={b.id} box={b} />
        ))}
      </Card>
      <Overline className="mt-2">Reservado</Overline>
      <Card padding="none" className="divide-y divide-border overflow-hidden">
        {reserved.map((b) => (
          <Row key={b.id} box={b} />
        ))}
      </Card>
      <div className="mt-2">
        <p className="mb-2 text-xs text-muted-foreground">A dónde fue cada dólar de tu pago</p>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-tile" role="img" aria-label="Distribución del pago">
          {boxes.map((b) => (
            <div
              key={b.id}
              className="h-full transition-[width] duration-700"
              style={{ width: `${(b.amount / total) * 100}%`, backgroundColor: BAR_COLOR[b.id] }}
            />
          ))}
        </div>
      </div>
      {(() => {
        const yielding = boxes.find((b) => b.id === 'rendimiento')?.amount ?? 0
        const yearly = Math.round(yielding * 0.045)
        return (
          <Card className="mt-2">
            <p className="text-sm font-semibold">¿Qué habría pasado?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Si esos {formatUSDShort(yielding)} se quedaban quietos en tu cuenta: $0 al año.
            </p>
            <p className="mt-1 text-sm">
              Con Piggie al 4.50% (MEXt): ≈ {formatUSDShort(yearly)} al año.
            </p>
          </Card>
        )
      })()}
    </section>
  )
}
