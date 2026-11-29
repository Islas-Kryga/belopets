'use client'

import Link from 'next/link'
import { ChevronRight, CircleCheck, Target } from 'lucide-react'
import { Card } from '@/components/common'
import { useMissions } from '@/core/hooks/use-belopets'

/** Reto del día en la cartera, compacto: lleva a Misiones. */
export function DailyChallenge() {
  const { data } = useMissions()
  if (!data) return null
  const { daily, xp } = data
  const Icon = daily.done ? CircleCheck : Target
  return (
    <Card as="section" padding="md" aria-label="Reto de hoy">
      <Link href="/misiones" className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/70">
        <Icon className="size-6 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">
            Reto de hoy · Nivel {xp.level}
          </p>
          <p className="font-semibold text-pretty">{daily.done ? `Cumplido: ${daily.title.toLowerCase()}` : daily.title}</p>
        </div>
        <span className="rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold whitespace-nowrap text-primary">
          {daily.done ? 'Listo' : `+${daily.xp} XP`}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </Card>
  )
}
