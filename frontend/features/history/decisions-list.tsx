'use client'

import { Card, IconTile, SectionHeader } from '@/components/common'
import { formatTime } from '@/core/format'
import { useDecisions } from '@/core/hooks/use-belopets'
import { ACTOR_NAMES } from '@/core/pets'

/** Rules that chose to wait so a higher-priority one was not left short, each with its reason. */
export function DecisionsList() {
  const { data = [] } = useDecisions()
  if (!data.length) return null

  return (
    <Card as="section" aria-labelledby="decisiones-title">
      <SectionHeader id="decisiones-title" title="Lo que tus pets decidieron esperar" />
      <ul className="flex flex-col gap-3">
        {data.map((d) => (
          <li key={d.id} className="flex items-start gap-3">
            <IconTile icon={d.petType} size="sm" alt={ACTOR_NAMES[d.petType]} />
            <div className="min-w-0">
              <p className="text-sm">{d.reason}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {ACTOR_NAMES[d.petType]} · no propuso nada · {formatTime(d.createdAt)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
