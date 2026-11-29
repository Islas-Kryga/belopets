'use client'

import Link from 'next/link'
import { Card, SectionHeader } from '@/components/common'
import { buttonVariants } from '@/components/ui/button'
import { useMoods } from '@/core/hooks/use-belopets'
import { ACTOR_NAMES, PET_IMAGES } from '@/core/pets'
import { MoodBadge } from './mood-badge'

/** Cómo están tus pets: su ánimo sale de reglas fijas sobre tu plata, no de un LLM. */
export function PetMoods() {
  const { data: moods = [] } = useMoods()
  if (moods.length === 0) return null
  return (
    <section aria-labelledby="animo-title">
      <SectionHeader id="animo-title" title="Cómo están tus pets" />
      <Card as="ul" padding="lg" className="divide-y divide-border">
        {moods.map((m) => (
          <li key={m.petType} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={PET_IMAGES[m.petType]} alt="" className="size-10 shrink-0" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {ACTOR_NAMES[m.petType]}
                  <MoodBadge mood={m.mood} />
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{m.reason}</p>
              </div>
            </div>
            {m.cta ? (
              <Link href={m.cta.href} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'self-start sm:self-center' })}>
                {m.cta.label}
              </Link>
            ) : null}
          </li>
        ))}
      </Card>
    </section>
  )
}
