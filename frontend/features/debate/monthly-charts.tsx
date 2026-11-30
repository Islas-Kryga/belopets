'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import * as echarts from 'echarts/core'
import type { DefaultLabelFormatterCallbackParams, EChartsOption, TooltipComponentFormatterCallbackParams } from 'echarts'
import { Card, EChart, SectionHeader } from '@/components/common'
import type { EChartClickParams } from '@/components/common'
import { formatUSD, formatUSDShort } from '@/core/format'
import { useBoxes, useMovements } from '@/core/hooks/use-belopets'
import { PET_COLORS } from '@/core/pets'
import type { MonthlyReport, Movement } from '@/core/types'

/** Gris para lo que salió: no es trabajo de ningún pet. */
const SALIO = '#94A3B8'
/** Verde para lo que queda en caja: es lo que se queda, no lo de un pet. */
const CAJA = '#34D399'

/** Colores de texto y rejilla según el tema (la app arranca en oscuro). */
function useChartTheme(dark: boolean) {
  return useMemo(
    () => ({
      text: dark ? '#94A3B8' : '#64748B',
      axis: dark ? '#1E293B' : '#E2E8F0',
      tooltipBg: dark ? '#0F172A' : '#FFFFFF',
      tooltipBorder: dark ? '#334155' : '#E2E8F0',
      tooltipText: dark ? '#F1F5F9' : '#0F172A',
    }),
    [dark],
  )
}

const gradient = (from: string, to: string) =>
  new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: from },
    { offset: 1, color: to },
  ])

type Split = { key: string; label: string; value: number; color: string }

/** A dónde fue lo que entró: lo que salió, lo de impuestos, lo que rinde y lo que queda en caja. */
function splitOf(totals: MonthlyReport['totals']): Split[] {
  const caja = Math.max(0, totals.in - totals.out - totals.taxesSaved - totals.yieldMoved)
  return [
    { key: 'salio', label: 'Salió', value: totals.out, color: SALIO },
    { key: 'impuestos', label: 'Impuestos', value: totals.taxesSaved, color: PET_COLORS.taxie },
    { key: 'rendir', label: 'A rendir', value: totals.yieldMoved, color: PET_COLORS.piggie },
    { key: 'caja', label: 'Queda en caja', value: caja, color: CAJA },
  ]
}

const startOfWeek = (d: Date) => {
  const x = new Date(d)
  const day = (x.getUTCDay() + 6) % 7
  x.setUTCDate(x.getUTCDate() - day)
  x.setUTCHours(0, 0, 0, 0)
  return x
}

type WeekRow = { label: string; in: number; out: number }

/** Entró y salió por semana, últimas 6 semanas (lunes a domingo). También la usa la tarjeta de Inicio. */
export function weeksOf(movements: Movement[]): WeekRow[] {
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

/** Proyección a 12 meses: lo que ya rinde + apartar lo mismo cada mes al 4.5% anual (MEXt). */
function projectionOf(start: number, monthly: number): { labels: string[]; values: number[] } {
  const r = 0.045 / 12
  const labels: string[] = ['hoy']
  const values: number[] = [Math.round(start)]
  const now = new Date()
  for (let k = 1; k <= 12; k++) {
    const d = new Date(now.getFullYear(), now.getMonth() + k, 1)
    labels.push(d.toLocaleDateString('es-MX', { month: 'short' }))
    const growth = Math.pow(1 + r, k)
    values.push(Math.round(start * growth + monthly * ((growth - 1) / r)))
  }
  return { labels, values }
}

/** Tocar un nodo del flujo abre el chat con Pulpi ya preguntando por ese dinero. */
const QUESTION_BY_NODE: Record<string, (t: MonthlyReport['totals']) => string> = {
  Entró: () => '¿Cuánto entró este mes y de dónde?',
  Salió: () => '¿En qué se fue mi dinero este mes?',
  Impuestos: (t) => `¿Por qué Taxie separó ${formatUSD(t.taxesSaved)} para impuestos este mes?`,
  'A rendir': () => '¿Cuánto tengo rindiendo y cuánto voy a ganar?',
  'Queda en caja': () => '¿Cuánto tengo libre ahora mismo?',
}

/** Gráficas de Mi mes: el flujo de tu dinero, semana a semana y tu dinero en 12 meses. */
export function MonthlyCharts({ totals }: { totals: MonthlyReport['totals'] }) {
  const router = useRouter()
  const { data: movements } = useMovements()
  const { data: boxes = [] } = useBoxes()
  const { resolvedTheme } = useTheme()
  const theme = useChartTheme(resolvedTheme !== 'light')
  const split = useMemo(() => splitOf(totals), [totals])
  const weeks = useMemo(() => (movements ? weeksOf(movements) : null), [movements])
  const total = totals.in
  const rindiendo = boxes.find((b) => b.id === 'rendimiento')?.amount ?? 0
  /** Simulador: cuánto apartarías al mes (por defecto, lo que ya apartas). */
  const [simMonthly, setSimMonthly] = useState<number | null>(null)
  const monthly = simMonthly ?? totals.yieldMoved
  const simulating = simMonthly !== null && simMonthly !== totals.yieldMoved
  const projection = useMemo(() => projectionOf(rindiendo, monthly), [rindiendo, monthly])
  const realProjection = useMemo(() => projectionOf(rindiendo, totals.yieldMoved), [rindiendo, totals.yieldMoved])
  const saved = totals.yieldEarnedEstimate + totals.subscriptionsSaved

  /** Tocar un nodo (o su flecha) abre el chat con Pulpi ya preguntando por ese dinero. */
  const askPulpi = (params: EChartClickParams) => {
    const target = params.data?.target ?? params.name
    const question = target ? QUESTION_BY_NODE[target]?.(totals) : undefined
    if (question) router.push(`/chat?pregunta=${encodeURIComponent(question)}`)
  }

  const sankeyOption: EChartsOption = useMemo(
    () => ({
      animationDuration: 900,
      animationEasing: 'cubicOut',
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.tooltipText, fontSize: 13 },
        formatter: (p: TooltipComponentFormatterCallbackParams) => {
          const one = Array.isArray(p) ? p[0] : p
          const d = one?.data as { source?: string; target?: string; value?: number } | undefined
          if (d?.source && d.target) return `${d.source} → ${d.target}: ${formatUSD(d.value ?? 0)}`
          return `${one?.name ?? ''}: ${formatUSD(Number(one?.value ?? 0))}`
        },
      },
      series: [
        {
          type: 'sankey',
          left: 8,
          right: 120,
          top: 8,
          bottom: 8,
          nodeWidth: 14,
          nodeGap: 20,
          layoutIterations: 0,
          emphasis: { focus: 'adjacency' },
          lineStyle: { color: 'gradient', opacity: 0.45, curveness: 0.5 },
          label: {
            color: theme.text,
            fontSize: 12,
            formatter: (p: DefaultLabelFormatterCallbackParams) => `${p.name}\n${formatUSDShort(Number(p.value ?? 0))}`,
          },
          data: [
            { name: 'Entró', value: total, itemStyle: { color: PET_COLORS.pulpi } },
            { name: 'Salió', value: split[0].value, itemStyle: { color: SALIO } },
            { name: 'Impuestos', value: split[1].value, itemStyle: { color: PET_COLORS.taxie } },
            { name: 'A rendir', value: split[2].value, itemStyle: { color: PET_COLORS.piggie } },
            { name: 'Queda en caja', value: split[3].value, itemStyle: { color: CAJA } },
          ],
          links: [
            { source: 'Entró', target: 'Salió', value: split[0].value },
            { source: 'Entró', target: 'Impuestos', value: split[1].value },
            { source: 'Entró', target: 'A rendir', value: split[2].value },
            { source: 'Entró', target: 'Queda en caja', value: split[3].value },
          ],
        },
      ],
    }),
    [split, theme, total],
  )

  const weeklyOption: EChartsOption | null = useMemo(() => {
    if (!weeks) return null
    return {
      animationDuration: 800,
      animationEasing: 'cubicOut',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148, 163, 184, 0.08)' } },
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.tooltipText, fontSize: 13 },
        formatter: (ps: TooltipComponentFormatterCallbackParams) => {
          const arr = Array.isArray(ps) ? ps : [ps]
          return [`Semana del ${arr[0]?.name ?? ''}`, ...arr.map((p) => `${p.marker ?? ''} ${p.seriesName}: ${formatUSD(Number(p.value ?? 0))}`)].join('<br/>')
        },
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: theme.text, fontSize: 12 },
        itemWidth: 10,
        itemHeight: 10,
      },
      grid: { left: 8, right: 8, top: 32, bottom: 0, containLabel: true },
      xAxis: {
        type: 'category',
        data: weeks.map((w) => w.label),
        axisLine: { lineStyle: { color: theme.axis } },
        axisTick: { show: false },
        axisLabel: { color: theme.text, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: theme.text, fontSize: 11, formatter: (v: number) => formatUSDShort(v) },
        splitLine: { lineStyle: { color: theme.axis } },
      },
      series: [
        {
          name: 'Entró',
          type: 'bar',
          data: weeks.map((w) => w.in),
          barWidth: 14,
          itemStyle: { borderRadius: [6, 6, 0, 0], color: gradient('#38BDF8', PET_COLORS.pulpi) },
        },
        {
          name: 'Salió',
          type: 'bar',
          data: weeks.map((w) => w.out),
          barWidth: 14,
          itemStyle: { borderRadius: [6, 6, 0, 0], color: gradient('#CBD5E1', SALIO) },
        },
      ],
    }
  }, [weeks, theme])

  const projectionOption: EChartsOption = useMemo(
    () => ({
      animationDuration: 900,
      animationEasing: 'cubicOut',
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.tooltipText, fontSize: 13 },
        formatter: (ps: TooltipComponentFormatterCallbackParams) => {
          const arr = Array.isArray(ps) ? ps : [ps]
          return `${arr[0]?.name ?? ''}: ${formatUSD(Number(arr[0]?.value ?? 0))} rindiendo`
        },
      },
      grid: { left: 8, right: 8, top: 12, bottom: 0, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: projection.labels,
        axisLine: { lineStyle: { color: theme.axis } },
        axisTick: { show: false },
        axisLabel: { color: theme.text, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: theme.text, fontSize: 11, formatter: (v: number) => formatUSDShort(v) },
        splitLine: { lineStyle: { color: theme.axis } },
      },
      series: [
        {
          name: 'Rindiendo',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          showSymbol: false,
          emphasis: { focus: 'series' },
          data: projection.values,
          lineStyle: { width: 3, color: PET_COLORS.piggie },
          itemStyle: { color: PET_COLORS.piggie },
          areaStyle: { color: gradient('rgba(244, 114, 182, 0.35)', 'rgba(244, 114, 182, 0.02)') },
        },
      ],
    }),
    [projection, theme],
  )

  if (total <= 0) return null

  return (
    <div className="flex flex-col gap-6">
      <Card as="section" padding="lg" aria-label="Lo que Belopets te ahorró este mes">
        <SectionHeader title="Lo que Belopets te ahorró" aside={<span className="text-sm text-muted-foreground">este mes</span>} />
        <p className="text-display font-bold tabular-nums" style={{ color: CAJA }}>
          {formatUSD(saved)}
        </p>
        <ul className="mt-3 flex flex-col gap-1.5 text-sm">
          <li className="flex justify-between gap-2">
            <span className="text-muted-foreground">Rendimiento estimado (Piggie)</span>
            <span className="font-semibold tabular-nums">{formatUSD(totals.yieldEarnedEstimate)}</span>
          </li>
          <li className="flex justify-between gap-2">
            <span className="text-muted-foreground">Suscripciones frenadas (Spike)</span>
            <span className="font-semibold tabular-nums">{formatUSD(totals.subscriptionsSaved)}</span>
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          Y Taxie ya separó {formatUSD(totals.taxesSaved)} para que los impuestos no te sorprendan.
        </p>
      </Card>

      <Card as="section" padding="lg" aria-label="El flujo de tu dinero">
        <SectionHeader title="El flujo de tu dinero" aside={<span className="text-sm text-muted-foreground">Entraron {formatUSD(total)}</span>} />
        <EChart
          option={sankeyOption}
          height={260}
          ariaLabel="Diagrama del flujo de tu dinero: de lo que entró a impuestos, rendimiento, lo que salió y lo que queda en caja"
          onClick={askPulpi}
        />
        <p className="mt-2 text-xs text-muted-foreground">Toca un nodo para preguntarle a Pulpi por ese dinero.</p>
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
        {weeklyOption ? (
          <EChart option={weeklyOption} height={224} ariaLabel="Barras por semana de lo que entró y lo que salió" />
        ) : (
          <p className="text-sm text-muted-foreground">Cargando la tendencia…</p>
        )}
      </Card>

      <Card as="section" padding="lg" aria-label="Tu dinero en 12 meses">
        <SectionHeader
          title="Tu dinero en 12 meses"
          aside={
            <span className="text-sm text-muted-foreground">
              ≈ {formatUSD(projection.values[12])} · Estimación
              {simulating ? ` · ${projection.values[12] >= realProjection.values[12] ? '+' : '−'}${formatUSD(Math.abs(projection.values[12] - realProjection.values[12]))} vs hoy` : ''}
            </span>
          }
        />
        <EChart option={projectionOption} height={224} ariaLabel="Proyección de lo que rinde tu dinero en 12 meses" />
        <div className="mt-4">
          <label htmlFor="simulador-aparto" className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">¿Qué pasaría si…?</span>
            <span className="font-bold tabular-nums">aparto {formatUSD(monthly)} al mes</span>
          </label>
          <input
            id="simulador-aparto"
            type="range"
            min={0}
            max={Math.max(1000, totals.yieldMoved)}
            step={50}
            value={monthly}
            onChange={(e) => setSimMonthly(Number(e.target.value))}
            className="mt-2 w-full accent-[#F472B6]"
            aria-label="Cuánto apartarías al mes para rendir"
          />
          <div className="mt-1 flex justify-between text-xs text-muted-foreground" aria-hidden>
            <span>$0</span>
            <span>{formatUSDShort(Math.max(1000, totals.yieldMoved))}</span>
          </div>
          {simulating ? (
            <button
              type="button"
              onClick={() => setSimMonthly(null)}
              className="mt-2 text-sm font-medium text-primary underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              Volver a lo real ({formatUSD(totals.yieldMoved)} al mes)
            </button>
          ) : null}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Si apartas {formatUSD(monthly)} cada mes al 4.5% anual (MEXt), en 12 meses tendrías ≈{' '}
          {formatUSD(projection.values[12])} rindiendo.
          {simulating ? ` Con lo que apartas hoy serían ≈ ${formatUSD(realProjection.values[12])}.` : ''} Es una
          estimación, no una promesa.
        </p>
      </Card>
    </div>
  )
}
