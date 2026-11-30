'use client'

import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, SectionHeader } from '@/components/common'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { formatUSD, formatUSDShort } from '@/core/format'
import { useMovements } from '@/core/hooks/use-belopets'
import { PET_COLORS } from '@/core/pets'
import type { MonthlyReport, Movement } from '@/core/types'

/** Gris para lo que salió: no es trabajo de ningún pet. */
const SALIO = '#94A3B8'

type Split = { key: string; label: string; value: number; color: string }

/** A dónde fue lo que entró: lo que salió, lo de impuestos, lo que rinde y lo que queda en caja. */
function splitOf(totals: MonthlyReport['totals']): Split[] {
  const caja = Math.max(0, totals.in - totals.out - totals.taxesSaved - totals.yieldMoved)
  return [
    { key: 'salio', label: 'Salió', value: totals.out, color: SALIO },
    { key: 'impuestos', label: 'Impuestos', value: totals.taxesSaved, color: PET_COLORS.taxie },
    { key: 'rendir', label: 'A rendir', value: totals.yieldMoved, color: PET_COLORS.piggie },
    { key: 'caja', label: 'Queda en caja', value: caja, color: PET_COLORS.pulpi },
  ]
}

const SPLIT_CONFIG: ChartConfig = {
  salio: { label: 'Salió', color: SALIO },
  impuestos: { label: 'Impuestos', color: PET_COLORS.taxie },
  rendir: { label: 'A rendir', color: PET_COLORS.piggie },
  caja: { label: 'Queda en caja', color: PET_COLORS.pulpi },
}

const TREND_CONFIG: ChartConfig = {
  in: { label: 'Entró', color: PET_COLORS.pulpi },
  out: { label: 'Salió', color: SALIO },
}

const startOfWeek = (d: Date) => {
  const x = new Date(d)
  const day = (x.getUTCDay() + 6) % 7
  x.setUTCDate(x.getUTCDate() - day)
  x.setUTCHours(0, 0, 0, 0)
  return x
}

type WeekRow = { label: string; in: number; out: number }

/** Entró y salió por semana, últimas 6 semanas (lunes a domingo). */
function weeksOf(movements: Movement[]): WeekRow[] {
  const thisMonday = startOfWeek(new Date())
  const weeks: (WeekRow & { start: number })[] = Array.from({ length: 6 }, (_, i) => {
    const monday = new Date(thisMonday)
    monday.setUTCDate(monday.getUTCDate() - 7 * (5 - i))
    return {
      start: monday.getTime(),
      label: monday.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
      in: 0,
      out: 0,
    }
  })
  for (const m of movements) {
    if (m.status !== 'done' || (m.direction !== 'in' && m.direction !== 'out')) continue
    const w = weeks.find((w) => w.start === startOfWeek(new Date(m.createdAt)).getTime())
    if (!w) continue
    if (m.direction === 'in') w.in += m.amount
    else w.out += m.amount
  }
  return weeks.map(({ label, in: i, out: o }) => ({ label, in: i, out: o }))
}

/** Gráficas de Mi mes: a dónde fue tu dinero y cómo entró y salió semana a semana. */
export function MonthlyCharts({ totals }: { totals: MonthlyReport['totals'] }) {
  const { data: movements } = useMovements()
  const split = useMemo(() => splitOf(totals), [totals])
  const weeks = useMemo(() => (movements ? weeksOf(movements) : null), [movements])
  const total = totals.in
  const barData = useMemo(
    () => [{ name: 'mes', salio: split[0].value, impuestos: split[1].value, rendir: split[2].value, caja: split[3].value }],
    [split],
  )

  if (total <= 0) return null

  return (
    <div className="flex flex-col gap-6">
      <Card as="section" padding="lg" aria-label="A dónde fue tu dinero">
        <SectionHeader title="A dónde fue tu dinero" aside={<span className="text-sm text-muted-foreground">Entraron {formatUSD(total)}</span>} />
        <ChartContainer config={SPLIT_CONFIG} className="aspect-auto h-12">
          <BarChart layout="vertical" data={barData} margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
            <XAxis type="number" hide domain={[0, total]} />
            <YAxis type="category" dataKey="name" hide />
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Bar dataKey="salio" stackId="total" fill={SALIO} radius={[6, 0, 0, 6]} />
            <Bar dataKey="impuestos" stackId="total" fill={PET_COLORS.taxie} />
            <Bar dataKey="rendir" stackId="total" fill={PET_COLORS.piggie} />
            <Bar dataKey="caja" stackId="total" fill={PET_COLORS.pulpi} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ChartContainer>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {split.map((s) => (
            <li key={s.key} className="flex items-center gap-2 text-sm">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
              <span className="min-w-0 truncate text-muted-foreground">{s.label}</span>
              <span className="ml-auto font-bold tabular-nums">{formatUSDShort(s.value)}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card as="section" padding="lg" aria-label="Entró y salió por semana">
        <SectionHeader title="Semana a semana" aside={<span className="text-sm text-muted-foreground">Últimas 6 semanas</span>} />
        {weeks ? (
          <ChartContainer config={TREND_CONFIG} className="aspect-auto h-56">
            <BarChart data={weeks} margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => formatUSDShort(Number(v))} width={52} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="in" fill={PET_COLORS.pulpi} radius={[4, 4, 0, 0]} />
              <Bar dataKey="out" fill={SALIO} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        ) : (
          <p className="text-sm text-muted-foreground">Cargando la tendencia…</p>
        )}
      </Card>
    </div>
  )
}
