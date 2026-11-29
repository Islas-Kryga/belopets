'use client'

import { Award, Flame, Lock } from 'lucide-react'
import { Card, SectionHeader } from '@/components/common'
import { useAchievements, useStreak } from '@/core/hooks/use-belopets'

const QUINCENA_DAYS = 15

/**
 * Racha quincenal estilo Duolingo: sube cada quincena con al menos un ahorro o impuestos aprobado.
 * Abajo, la última insignia y todas las demás. XP por hábitos, nunca por montos.
 */
export function StreakCard() {
  const { data: streak } = useStreak()
  const { data: badges = [] } = useAchievements()
  if (!streak) return null

  const unlocked = badges.filter((b) => b.unlocked)
  const latest = [...unlocked].sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))[0]
  const progress = streak.doneThisQuincena ? 100 : Math.min(100, Math.round(((QUINCENA_DAYS - streak.daysLeft) / QUINCENA_DAYS) * 100))

  return (
    <Card as="section" id="racha" padding="lg" aria-label="Tu racha" className="scroll-mt-24">
      <SectionHeader
        title="Tu racha"
        aside={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold text-primary">
            <Flame className="size-4" aria-hidden />
            Mejor: {streak.best}
          </span>
        }
      />
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-display font-bold tabular-nums">{streak.current}</span>
        <span className="text-lg text-muted-foreground">quincenas seguidas</span>
        <span className="rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold whitespace-nowrap text-primary">{streak.xp} XP</span>
      </p>
      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-tile"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progreso de esta quincena"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-3 text-sm font-medium">
        {streak.doneThisQuincena
          ? 'Esta quincena ya cuenta. Sigue así la próxima.'
          : `Te quedan ${streak.daysLeft} ${streak.daysLeft === 1 ? 'día' : 'días'}: aprueba un ahorro o tus impuestos para no perder tu racha.`}
      </p>

      {latest ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-tile px-3 py-2 text-sm">
          <Award className="size-4 shrink-0 text-primary" aria-hidden />
          <span>
            Última insignia: <span className="font-semibold">{latest.title}</span>
          </span>
        </p>
      ) : null}

      {badges.length ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-primary">
            Tus insignias ({unlocked.length} de {badges.length})
          </summary>
          <ul className="mt-3 flex flex-col gap-2.5">
            {badges.map((b) => (
              <li key={b.id} className="flex items-start gap-2.5">
                {b.unlocked ? (
                  <Award className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                ) : (
                  <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className={b.unlocked ? '' : 'text-muted-foreground'}>
                  <span className="font-medium">{b.title}</span>
                  {b.progress && !b.unlocked ? ` · ${b.progress.current} de ${b.progress.target}` : ''}
                  <span className="block text-xs text-muted-foreground">{b.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Card>
  )
}
