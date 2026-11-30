'use client'

import { ShieldCheck, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { api, useAction, useBoxes, useMonthlyReport, useRules, useSettings } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES, BOX_COLORS } from '@/core/pets'
import type { Box, BoxId } from '@/core/types'
import { AnimatedAmount, Card, ChoiceChips, IconTile, Overline } from '@/components/common'
import { Switch } from '@/components/ui/switch'

const EMERGENCY_GOALS = [300, 500, 1000, 1500] as const

/**
 * Depósito automático de una cajita. Encenderlo es tu sí para esa regla: el
 * servidor la aplica al llegar cada pago, con los mismos topes y 30 s para deshacer.
 */
function AutoDeposit({ box }: { box: Box }) {
  const { data: settings } = useSettings()
  const { data: rules } = useRules()
  const run = useAction()
  const auto =
    box.id === 'impuestos'
      ? {
          key: 'autoDepositImpuestos' as const,
          label: 'Sepáralo solo de cada pago',
          sub: `Taxie separa ${rules?.taxie.percent ?? 15}% de cada pago sin esperar tu sí`,
          on: 'Automático: Taxie separará tus impuestos al llegar cada pago.',
          off: 'Apagado: Taxie te pedirá tu sí cada vez.',
        }
      : box.id === 'rendimiento'
        ? {
            key: 'autoDepositRindiendo' as const,
            label: 'Apártalo solo de cada pago',
            sub: `Piggie aparta hasta ${formatUSDShort(rules?.piggie.maxToYield ?? 100)} de cada pago sin esperar tu sí`,
            on: 'Automático: Piggie pondrá a rendir al llegar cada pago.',
            off: 'Apagado: Piggie te pedirá tu sí cada vez.',
          }
        : null
  if (!auto) return null
  const toggle = (v: boolean) =>
    run(async () => {
      try {
        await api.updateSettings({ [auto.key]: v })
        toast.success(v ? auto.on : auto.off)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'No se guardó el cambio.')
      }
    })
  return (
    <label className="flex items-center justify-between gap-3 border-t border-border pt-3">
      <span>
        <span className="block text-sm font-medium">{auto.label}</span>
        <span className="block text-xs text-muted-foreground">{auto.sub}. Topes y deshacer, igual.</span>
      </span>
      <Switch checked={settings?.[auto.key] ?? false} onCheckedChange={toggle} aria-label={auto.label} />
    </label>
  )
}

/** Fondo de emergencias: meta elegida por la persona y la regla EMERGENCY_FIRST a la vista. */
function EmergencyGoal({ box }: { box: Box }) {
  const run = useAction()
  const goal = box.goal ?? 0
  const pct = goal > 0 ? Math.min(100, Math.round((box.amount / goal) * 100)) : 0
  const setGoal = (emergencyGoal: number) =>
    run(async () => {
      try {
        await api.updateRules({ petType: 'piggie', rules: { emergencyGoal } })
        toast.success(`Meta del fondo: ${formatUSDShort(emergencyGoal)}. Piggie la llena antes de poner plata a rendir.`)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'No se guardó la meta.')
      }
    })
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <p className="flex items-start gap-1.5 text-xs">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
        <span>
          <span className="font-semibold">Primero el fondo de emergencias:</span> Piggie lo llena antes de poner plata a rendir.
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        {formatUSDShort(box.amount)} de {formatUSDShort(goal)} · {pct}% de tu meta
      </p>
      <ChoiceChips
        label="Meta del fondo de emergencias"
        options={EMERGENCY_GOALS}
        value={(EMERGENCY_GOALS as readonly number[]).includes(goal) ? (goal as (typeof EMERGENCY_GOALS)[number]) : EMERGENCY_GOALS[0]}
        format={(v) => formatUSDShort(v)}
        onChange={setGoal}
      />
    </div>
  )
}

function BoxCard({ box, total, monthlyYield }: { box: Box; total: number; monthlyYield: number }) {
  const pct = total > 0 ? Math.round((box.amount / total) * 100) : 0
  /** Meta sugerida para lo que rinde: $1,000, con el ritmo real de este mes. */
  const yieldGoal = 1000
  const yieldRemaining = Math.max(0, yieldGoal - box.amount)
  const yieldMonths = monthlyYield > 0 ? Math.ceil(yieldRemaining / monthlyYield) : null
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
          <TrendingUp className="size-3" aria-hidden />≈ {formatUSDShort(Math.round(box.amount * 0.045))} al año con MEXt 4.50% · estimación
        </p>
      ) : box.note ? (
        <p className="text-xs text-muted-foreground">{box.note}</p>
      ) : null}
      {box.id === 'rendimiento' ? (
        <p className="text-xs text-muted-foreground">
          {yieldRemaining <= 0
            ? `Meta sugerida: ya pasaste los ${formatUSDShort(yieldGoal)} rindiendo.`
            : yieldMonths !== null
              ? `Meta sugerida: ${formatUSDShort(yieldGoal)} rindiendo · a este ritmo (${formatUSDShort(monthlyYield)} al mes) llegas en ~${yieldMonths} ${yieldMonths === 1 ? 'mes' : 'meses'}.`
              : `Meta sugerida: ${formatUSDShort(yieldGoal)} rindiendo · te faltan ${formatUSDShort(yieldRemaining)}.`}
        </p>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-tile" role="img" aria-label={`${box.name}: ${pct}% de tu dinero`}>
        <div className="h-full transition-[width] duration-700" style={{ width: `${pct}%`, backgroundColor: BOX_COLORS[box.id] }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {pct}% de tu dinero · {box.group === 'disponible' ? 'Disponible' : 'Reservado'}
      </p>
      {box.id === 'emergencias' ? <EmergencyGoal box={box} /> : <AutoDeposit box={box} />}
    </Card>
  )
}

/** Todas las cajitas, agrupadas en Disponible y Reservado. */
export function BoxesList() {
  const { data: boxes = [] } = useBoxes()
  const { data: report } = useMonthlyReport()
  const total = boxes.reduce((s, b) => s + b.amount, 0)
  const free = boxes.filter((b) => b.group === 'disponible')
  const reserved = boxes.filter((b) => b.group === 'reservado')
  const monthlyYield = report?.totals.yieldMoved ?? 0

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Cajitas disponibles" className="flex flex-col gap-3">
        <Overline>Disponible</Overline>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {free.map((b) => (
            <BoxCard key={b.id} box={b} total={total} monthlyYield={monthlyYield} />
          ))}
        </div>
      </section>
      <section aria-label="Cajitas reservadas" className="flex flex-col gap-3">
        <Overline>Reservado</Overline>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {reserved.map((b) => (
            <BoxCard key={b.id} box={b} total={total} monthlyYield={monthlyYield} />
          ))}
        </div>
      </section>
    </div>
  )
}
