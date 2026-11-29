'use client'

import Link from 'next/link'
import { Lightbulb } from 'lucide-react'
import { Card, SectionHeader } from '@/components/common'
import { buttonVariants } from '@/components/ui/button'
import { useRecommendations } from '@/core/hooks/use-belopets'
import type { Recommendation } from '@/core/types'

export function RecommendationItem({ r }: { r: Recommendation }) {
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <Lightbulb className="hidden size-5 shrink-0 text-tertiary sm:block" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-pretty">{r.title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{r.body}</p>
      </div>
      <Link href={r.cta.href} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'self-start sm:self-center' })}>
        {r.cta.label}
      </Link>
    </li>
  )
}

/** Hasta 3 recomendaciones sacadas de tus movimientos, cada una con su botón. Ninguna mueve dinero. */
export function Recommendations() {
  const { data: recs = [] } = useRecommendations()
  if (recs.length === 0) return null
  return (
    <section aria-labelledby="para-ti-title">
      <SectionHeader id="para-ti-title" title="Para ti" />
      <Card as="ul" padding="lg" className="divide-y divide-border">
        {recs.map((r) => (
          <RecommendationItem key={r.id} r={r} />
        ))}
      </Card>
    </section>
  )
}
