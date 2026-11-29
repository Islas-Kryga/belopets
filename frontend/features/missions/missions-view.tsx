'use client'

import Link from 'next/link'
import { Circle, CircleCheck, Target } from 'lucide-react'
import { Card, Chip, SectionHeader } from '@/components/common'
import { buttonVariants } from '@/components/ui/button'
import { useMissions, useRanking } from '@/core/hooks/use-belopets'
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

/** XP y nivel, reto del día, misiones de una vez y ranking demo. Todo por hábitos, nunca por montos. */
export function MissionsView() {
  const { data, error } = useMissions()
  const { data: ranking } = useRanking()
  if (error) return <p className="text-sm text-danger">No pudimos cargar tus misiones.</p>
  if (!data) return <p className="text-sm text-muted-foreground">Cargando tus misiones…</p>

  const { xp, daily, missions } = data
  const span = xp.nextLevelAt - xp.levelFloor
  const progress = Math.round(((xp.total - xp.levelFloor) / span) * 100)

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
          Racha {xp.streak} · Misiones {xp.missions} · Retos diarios {xp.daily}. Ganas XP por hábitos, nunca por cuánta plata mueves.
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

      <section aria-labelledby="misiones-title">
        <SectionHeader id="misiones-title" title="Misiones" aside={<span className="text-sm text-muted-foreground">{missions.filter((m) => m.done).length} de {missions.length}</span>} />
        <Card as="ul" padding="lg" className="divide-y divide-border">
          {missions.map((m) => (
            <MissionRow key={m.id} m={m} />
          ))}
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
