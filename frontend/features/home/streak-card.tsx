'use client'

import { Check, Flame } from 'lucide-react'
import { toast } from 'sonner'
import { api, useAction, useDailyChallenge, useSettings } from '@/core/hooks/use-belopets'
import { Card, SectionHeader } from '@/components/common'
import { Button } from '@/components/ui/button'

const QUINCENA_DAYS = 15

/** Racha quincenal estilo Duolingo: cada quincena entras, checas tus ahorros y Piggie mueve lo tuyo. */
export function StreakCard() {
  const { data: settings } = useSettings()
  const { data: challenge } = useDailyChallenge()
  const run = useAction()
  const quincenas = settings?.streakQuincenas ?? 0
  const daysLeft = settings?.streakDaysLeft ?? 0
  const xp = settings?.streakXp ?? 0
  const progress = Math.min(100, Math.round(((QUINCENA_DAYS - daysLeft) / QUINCENA_DAYS) * 100))

  const completeChallenge = () =>
    run(async () => {
      if (!challenge) return
      await api.completeDailyChallenge()
      toast.success(`Reto listo: ${challenge.title} (+${challenge.xp} XP)`)
    })

  return (
    <Card as="section" padding="lg" aria-label="Tu racha">
      <SectionHeader
        title="Tu racha"
        aside={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold text-primary">
            <Flame className="size-4" aria-hidden />
            {quincenas} quincenas seguidas
          </span>
        }
      />
      <p className="text-display">
        <span className="font-bold tabular-nums">{quincenas}</span>
        <span className="ml-2 text-lg text-muted-foreground">quincenas seguidas</span>
        <span className="ml-3 rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold text-primary">+{xp} XP</span>
      </p>
      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-tile"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progreso hacia la próxima quincena"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-3 text-sm font-medium">Te quedan {daysLeft} días para no perder tu racha</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Cada quincena entras, checas tus ahorros y Piggie mueve lo tuyo. Si fallas una quincena, pierdes la racha.
      </p>
      {challenge && (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
          <p className="text-sm font-medium">
            Reto de hoy: {challenge.title} · +{challenge.xp} XP
          </p>
          {challenge.done ? (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
              <Check className="size-4" aria-hidden />
              Listo
            </span>
          ) : (
            <Button variant="secondary" size="sm" onClick={completeChallenge}>
              Listo
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}
