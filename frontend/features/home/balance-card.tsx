'use client'

import { Eye, EyeOff, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { useBoxes } from '@/core/hooks/use-belopets'
import { AnimatedAmount, Card, TetherIcon } from '@/components/common'

const formatPlain = (v: number) => (Math.round(v * 100) / 100).toLocaleString('es-AR', { maximumFractionDigits: 2 })

/** Mirrors belo's "Saldo disponible" card. */
export function BalanceCard() {
  const { data: boxes = [] } = useBoxes()
  const [hidden, setHidden] = useState(false)
  const free = boxes.find((b) => b.id === 'disponible')?.amount ?? 0

  return (
    <Card as="section" padding="lg" aria-label="Saldo disponible">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">Saldo disponible</p>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <TetherIcon />
          USD₮
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <p className="text-display" aria-live="polite">
          {hidden ? <span className="font-bold">••••</span> : <AnimatedAmount value={free} format={formatPlain} />}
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
      <p className="mt-3 flex items-center gap-2 text-sm font-medium text-primary">
        <TrendingUp className="size-4" aria-hidden />
        Tus pets cuidan tu pago de hoy
      </p>
    </Card>
  )
}
