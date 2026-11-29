'use client'

import { Check, Target } from 'lucide-react'
import { toast } from 'sonner'
import { api, useAction, useMissions } from '@/core/hooks/use-belopets'
import { Card, SectionHeader } from '@/components/common'
import { Button } from '@/components/ui/button'

/** Misiones con XP: tres logros chicos en una lista compacta, sin pantallas nuevas. */
export function MissionsList() {
  const { data: missions } = useMissions()
  const run = useAction()
  if (!missions) return null
  const done = missions.filter((m) => m.done).length

  const complete = (id: string, title: string, xp: number) =>
    run(async () => {
      await api.completeMission(id)
      toast.success(`Misión lista: ${title} (+${xp} XP)`)
    })

  return (
    <Card as="section" padding="lg" aria-label="Misiones">
      <SectionHeader
        title="Misiones"
        aside={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold text-primary">
            <Target className="size-4" aria-hidden />
            {done} de {missions.length} listas
          </span>
        }
      />
      <ul className="space-y-3">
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
              <Button variant="secondary" size="sm" onClick={() => complete(m.id, m.title, m.xp)}>
                Completar
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}
