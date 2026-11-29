'use client'

import { ShieldCheck, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { api, useAction, useBoxes } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES, BOX_COLORS } from '@/core/pets'
import type { Box, BoxId } from '@/core/types'
import { AnimatedAmount, Card, ChoiceChips, IconTile, Overline } from '@/components/common'

const EMERGENCY_GOALS = [300, 500, 1000, 1500] as const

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
          <TrendingUp className="size-3" aria-hidden />≈ {formatUSDShort(Math.round(box.amount * 0.045))} al año con MEXt 4.50% · estimación
        </p>
      ) : box.note ? (
        <p className="text-xs text-muted-foreground">{box.note}</p>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-tile" role="img" aria-label={`${box.name}: ${pct}% de tu dinero`}>
        <div className="h-full transition-[width] duration-700" style={{ width: `${pct}%`, backgroundColor: BOX_COLORS[box.id] }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {pct}% de tu dinero · {box.group === 'disponible' ? 'Disponible' : 'Reservado'}
      </p>
      {box.id === 'emergencias' ? <EmergencyGoal box={box} /> : null}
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
