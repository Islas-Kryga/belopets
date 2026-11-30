'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Circle, CircleCheck, Target } from 'lucide-react'
import { toast } from 'sonner'
import { Card, Chip, SectionHeader } from '@/components/common'
import { buttonVariants } from '@/components/ui/button'
import { useMissions, useRanking, useStreak } from '@/core/hooks/use-belopets'
import { cn } from '@/lib/utils'
import type { Mission } from '@/core/types'

function MissionRow({ m }: { m: Mission }) {
  const Icon = m.done ? CircleCheck : Circle
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Icon className={cn('mt-0.5 size-5 shrink-0', m.done ? 'text-primary' : 'text-muted-foreground')} aria-hidden />
        <div className="min-w-0">
          <p className={cn('font-semibold text-pretty', m.done && 'text-muted-foreground line-through')}>{m.title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{m.description}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 self-start sm:self-center">
        <span className="text-sm font-semibold whitespace-nowrap text-primary">+{m.xp} XP</span>
        {m.done ? (
          <span className="sr-only">Cumplida</span>
        ) : (
          <Link href={m.cta.href} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            {m.cta.label}
          </Link>
        )}
      </div>
    </li>
  )
}

/**
 * Celebra cuando cumples una misión o el reto de hoy, y cuando subes de nivel.
 * Solo reacciona a cambios mientras estás en la página: la primera carga pone
 * la base y no celebra lo que ya estaba hecho.
 */
function useMissionCelebration(missions: Mission[] | undefined, daily: Mission | undefined, level: number | undefined) {
  const prev = useRef<{ done: Set<string>; dailyDone: boolean; level: number } | null>(null)
  useEffect(() => {
    if (!missions || !daily || level === undefined) return
    const done = new Set(missions.filter((m) => m.done).map((m) => m.id))
    const before = prev.current
    prev.current = { done, dailyDone: daily.done, level }
    if (!before) return
    const newlyDone = missions.filter((m) => m.done && !before.done.has(m.id))
    if (newlyDone.length > 0) {
      toast.success(`¡Misión cumplida! ${newlyDone[0].title} · +${newlyDone[0].xp} XP`)
    } else if (daily.done && !before.dailyDone) {
      toast.success(`¡Reto de hoy cumplido! +${daily.xp} XP`)
    }
    if (level > before.level) {
      toast.success(`¡Subiste al nivel ${level}!`)
    }
  }, [missions, daily, level])
}

/** XP y nivel, reto del día, misiones de una vez y ranking demo. Todo por hábitos, nunca por montos. */
export function MissionsView() {
  const { data, error } = useMissions()
  const { data: ranking } = useRanking()
  const { data: streak } = useStreak()
  useMissionCelebration(data?.missions, data?.daily, data?.xp.level)
  if (error) return <p className="text-sm text-danger">No pudimos cargar tus misiones.</p>
  if (!data) return <p className="text-sm text-muted-foreground">Cargando tus misiones…</p>

  const { xp, daily, missions } = data
  const span = xp.nextLevelAt - xp.levelFloor
  const progress = Math.round(((xp.total - xp.levelFloor) / span) * 100)
  const pending = missions.filter((m) => !m.done)
  const completed = missions.filter((m) => m.done)
  const next = pending[0]
  const rest = pending.slice(1)

  return (
    <div className="flex flex-col gap-8">
      <Card as="section" padding="lg" aria-label="Tu nivel">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-display font-bold tabular-nums">{xp.total}</span>
          <span className="text-lg text-muted-foreground">XP</span>
          <span className="rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold whitespace-nowrap text-primary">Nivel {xp.level}</span>
        </p>
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-tile"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progreso al nivel ${xp.level + 1}`}
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-3 text-sm font-medium">
          Te faltan {xp.nextLevelAt - xp.total} XP para el nivel {xp.level + 1}.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Racha de {streak?.current ?? 0} {streak?.current === 1 ? 'quincena' : 'quincenas'} · {xp.missions} XP de misiones · {xp.daily} XP de retos diarios. Ganas XP por hábitos, nunca por cuánta plata mueves.
        </p>
      </Card>

      <section aria-labelledby="reto-title">
        <SectionHeader id="reto-title" title="Reto de hoy" />
        <Card padding="lg" className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {daily.done ? <CircleCheck className="size-6 shrink-0 text-primary" aria-hidden /> : <Target className="size-6 shrink-0 text-primary" aria-hidden />}
            <div className="min-w-0">
              <p className="font-semibold text-pretty">{daily.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground text-pretty">
                {daily.done ? 'Listo por hoy. Mañana hay otro reto.' : daily.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-center">
            <span className="text-sm font-semibold whitespace-nowrap text-primary">+{daily.xp} XP</span>
            {daily.done ? null : (
              <Link href={daily.cta.href} className={buttonVariants({ size: 'sm' })}>
                {daily.cta.label}
              </Link>
            )}
          </div>
        </Card>
      </section>

      {next ? (
        <section aria-labelledby="siguiente-title">
          <SectionHeader id="siguiente-title" title="Tu siguiente misión" />
          <Card padding="lg" className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <Target className="size-6 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold text-pretty">{next.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{next.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-start sm:self-center">
              <span className="text-sm font-semibold whitespace-nowrap text-primary">+{next.xp} XP</span>
              <Link href={next.cta.href} className={buttonVariants({ size: 'sm' })}>
                {next.cta.label}
              </Link>
            </div>
          </Card>
        </section>
      ) : (
        <Card padding="lg">
          <div className="flex items-start gap-3">
            <CircleCheck className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="font-semibold text-pretty">¡Ya hiciste todas las misiones!</p>
              <p className="mt-0.5 text-sm text-muted-foreground text-pretty">Sigue con tu reto de hoy y tu racha.</p>
            </div>
          </div>
        </Card>
      )}

      <section aria-labelledby="misiones-title">
        <SectionHeader id="misiones-title" title="Misiones" aside={<span className="text-sm text-muted-foreground">{completed.length + (daily.done ? 1 : 0)} de {missions.length + 1}</span>} />
        <Card padding="lg">
          {rest.length > 0 ? (
            <ul className="divide-y divide-border">
              {rest.map((m) => (
                <MissionRow key={m.id} m={m} />
              ))}
            </ul>
          ) : null}
          {completed.length > 0 ? (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer font-medium text-primary">
                Ya las hiciste ({completed.length})
              </summary>
              <ul className="mt-3 divide-y divide-border">
                {completed.map((m) => (
                  <MissionRow key={m.id} m={m} />
                ))}
              </ul>
            </details>
          ) : null}
          {rest.length === 0 && completed.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay misiones por ahora.</p>
          ) : null}
        </Card>
      </section>

      {ranking ? (
        <section aria-labelledby="ranking-title">
          <SectionHeader id="ranking-title" title="Ranking por hábitos" />
          <Card padding="lg">
            <ol className="divide-y divide-border">
              {ranking.entries.map((e) => (
                <li key={e.name} className={cn('flex items-center gap-3 py-3 first:pt-0 last:pb-0', e.you && 'font-semibold')}>
                  <span className="w-6 text-right text-sm tabular-nums text-muted-foreground">{e.position}</span>
                  <span className="min-w-0 flex-1 truncate">{e.name}</span>
                  {e.you ? <Chip size="sm" tone="success">Tú</Chip> : e.demo ? <Chip size="sm">Demo</Chip> : null}
                  <span className="w-16 text-right text-sm tabular-nums">{e.xp} XP</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-muted-foreground text-pretty">{ranking.note}</p>
          </Card>
        </section>
      ) : null}
    </div>
  )
}
