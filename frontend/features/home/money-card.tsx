'use client'

import { Eye, EyeOff, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { EChartsOption } from 'echarts'
import { useBoxes, useMovements } from '@/core/hooks/use-belopets'
import { AnimatedAmount, Card, EChart, IconTile, UsdcIcon } from '@/components/common'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES, BOX_COLORS } from '@/core/pets'
import { weeksOf } from '@/features/debate/monthly-charts'
import type { Box } from '@/core/types'

const formatPlain = (v: number) => Math.round(v).toLocaleString('en-US')

/**
 * Tu dinero en una sola tarjeta: saldo disponible, tus tres cajitas,
 * el reparto y lo que rinde. Sin cifras repetidas.
 */
export function MoneyCard() {
  const { data: boxes = [], isLoading } = useBoxes()
  const { data: movements } = useMovements()
  const [hidden, setHidden] = useState(false)
  const free = boxes.find((b) => b.id === 'disponible')?.amount ?? 0
  const yielding = boxes.find((b) => b.id === 'rendimiento')?.amount ?? 0
  const total = boxes.reduce((sum, b) => sum + b.amount, 0) || 1
  const yearly = Math.round(yielding * 0.045)
  const weeks = useMemo(() => (movements ? weeksOf(movements) : null), [movements])
  /** Mini tendencia de las últimas 6 semanas: entró (azul) y salió (gris). */
  const sparkOption: EChartsOption | null = useMemo(() => {
    if (!weeks || !weeks.some((w) => w.in > 0 || w.out > 0)) return null
    return {
      animationDuration: 700,
      animationEasing: 'cubicOut',
      grid: { left: 0, right: 0, top: 6, bottom: 0, containLabel: false },
      xAxis: { type: 'category', show: false, boundaryGap: false, data: weeks.map((w) => w.label) },
      yAxis: { type: 'value', show: false },
      series: [
        {
          name: 'Entró',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: weeks.map((w) => w.in),
          lineStyle: { width: 2, color: '#38BDF8' },
          areaStyle: { color: 'rgba(56, 189, 248, 0.15)' },
        },
        {
          name: 'Salió',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: weeks.map((w) => w.out),
          lineStyle: { width: 2, color: '#94A3B8' },
        },
      ],
    }
  }, [weeks])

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

      {sparkOption && !hidden ? (
        <div className="mt-4">
          <EChart option={sparkOption} height={56} ariaLabel="Entró y salió por semana en las últimas 6 semanas" />
          <p className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-[#38BDF8]" aria-hidden /> Entró
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-[#94A3B8]" aria-hidden /> Salió
            </span>
            <span className="ml-auto">Últimas 6 semanas</span>
          </p>
        </div>
      ) : null}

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
