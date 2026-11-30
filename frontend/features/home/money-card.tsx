'use client'

import { Eye, EyeOff, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { useBoxes } from '@/core/hooks/use-belopets'
import { AnimatedAmount, Card, IconTile, UsdcIcon } from '@/components/common'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES, BOX_COLORS } from '@/core/pets'
import type { Box } from '@/core/types'

const formatPlain = (v: number) => Math.round(v).toLocaleString('en-US')

/**
 * Tu dinero en una sola tarjeta: saldo disponible, tus tres cajitas,
 * el reparto y lo que rinde. Sin cifras repetidas.
 */
export function MoneyCard() {
  const { data: boxes = [], isLoading } = useBoxes()
  const [hidden, setHidden] = useState(false)
  const free = boxes.find((b) => b.id === 'disponible')?.amount ?? 0
  const yielding = boxes.find((b) => b.id === 'rendimiento')?.amount ?? 0
  const total = boxes.reduce((sum, b) => sum + b.amount, 0) || 1
  const yearly = Math.round(yielding * 0.045)

  if (isLoading)
    return (
      <Card as="section" padding="lg" aria-label="Tu dinero">
        <p className="text-muted-foreground">Tu dinero</p>
        <p className="mt-2 text-display font-bold text-muted-foreground">Cargando tu saldo…</p>
      </Card>
    )

  return (
    <Card as="section" padding="lg" aria-label="Tu dinero">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">Tu dinero</p>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <UsdcIcon />
          USDT
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <p className="text-display" aria-live="polite">
          {hidden ? (
            <span className="font-bold">••••</span>
          ) : (
            <>
              <span className="mr-1 align-top text-2xl text-muted-foreground">$</span>
              <AnimatedAmount value={Math.floor(free)} format={formatPlain} />
              <span className="text-3xl text-tertiary">.{String(Math.round((free % 1) * 100)).padStart(2, '0')}</span>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => setHidden((h) => !h)}
          aria-label={hidden ? 'Mostrar saldo' : 'Ocultar saldo'}
          className="rounded-full p-2 text-foreground outline-none hover:bg-tile focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          {hidden ? <EyeOff className="size-6" /> : <Eye className="size-6" />}
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-1 border-t border-border pt-2">
        {boxes.map((box) => (
          <div key={box.id} className="flex items-center gap-3 py-2.5">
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
          </div>
        ))}
      </div>

      <div className="mt-3">
        <div className="flex h-2.5 overflow-hidden rounded-full bg-tile" role="img" aria-label="Distribución de tu dinero">
          {boxes.map((b) => (
            <div
              key={b.id}
              className="h-full transition-[width] duration-700"
              style={{ width: `${(b.amount / total) * 100}%`, backgroundColor: BOX_COLORS[b.id] }}
            />
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Con Piggie al 4.50% (MEXt): ≈ {formatUSDShort(yearly)} al año.
        </p>
      </div>
    </Card>
  )
}
