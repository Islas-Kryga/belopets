'use client'

import Link from 'next/link'
import { Check, ChevronDown, Target } from 'lucide-react'
import { useState } from 'react'
import { useMissions } from '@/core/hooks/use-belopets'
import { Card } from '@/components/common'
import { buttonVariants } from '@/components/ui/button'

/**
 * Misiones con XP en una lista compacta. Cada una se cumple haciendo el hábito
 * (el botón lleva ahí), nunca tocando "Completar": XP por hábitos, no por clics.
 */
export function MissionsList() {
  const { data } = useMissions()
  const [open, setOpen] = useState(false)
  if (!data) return null
  const missions = [data.daily, ...data.missions]
  const done = missions.filter((m) => m.done).length


  return (
    <Card as="section" padding="lg" aria-label="Misiones">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-tile px-3 py-2.5 text-left outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-base font-semibold">Misiones</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
            <Target className="size-3.5" aria-hidden />
            {done} de {missions.length} listas
          </span>
        </span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open ? (
      <ul className="mt-4 space-y-3">
        {missions.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{m.title}</p>
              <p className="text-sm text-muted-foreground">+{m.xp} XP</p>
            </div>
            {m.done ? (
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                <Check className="size-4" aria-hidden />
                Lista
              </span>
            ) : (
              <Link href={m.cta.href} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                {m.cta.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
      ) : null}
    </Card>
  )
}
