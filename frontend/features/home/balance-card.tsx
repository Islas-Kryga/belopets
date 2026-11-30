'use client'

import { Eye, EyeOff, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { useBoxes } from '@/core/hooks/use-belopets'
import { AnimatedAmount, Card, UsdcIcon } from '@/components/common'
import { formatUSD } from '@/core/format'

const formatPlain = (v: number) => Math.round(v).toLocaleString('en-US')

/** Mirrors belo's "Saldo disponible" card. */
export function BalanceCard() {
  const { data: boxes, isLoading } = useBoxes()
  const [hidden, setHidden] = useState(false)
  const free = boxes?.find((b) => b.id === 'disponible')?.amount ?? 0
  const yielding = boxes?.find((b) => b.id === 'rendimiento')?.amount ?? 0
  const total = (boxes ?? []).reduce((sum, b) => sum + b.amount, 0)

  if (isLoading)
    return (
      <Card as="section" padding="lg" aria-label="Saldo disponible">
        <p className="text-muted-foreground">Saldo disponible</p>
        <p className="mt-2 text-display font-bold text-muted-foreground">Cargando tu saldo…</p>
      </Card>
    )

  return (
    <Card as="section" padding="lg" aria-label="Saldo disponible">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">Saldo disponible</p>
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
      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold text-primary">
        <TrendingUp className="size-4" aria-hidden />
        {yielding > 0 ? `${formatUSD(yielding)} rindiendo · MEXt 4.50% anual` : 'Tus pets cuidan tu dinero'}
      </p>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
        <span className="text-muted-foreground">Patrimonio total con lo reservado</span>
        <span className="font-bold tabular-nums">{hidden ? '••••' : `${formatUSD(total)} USDT`}</span>
      </div>
    </Card>
  )
}
