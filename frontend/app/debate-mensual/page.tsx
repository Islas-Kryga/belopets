import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { MonthlyDebate } from '@/features/debate/monthly-debate'

export const metadata: Metadata = { title: 'Tu mes con tus pets · belo' }

/** Tu mes con tus pets: the pets debate the month's stats and deliver the final report. */
export default function DebateMensualPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Tu mes con tus pets"
        subtitle="Tus pets debaten tus números y te entregan el reporte. Sin que tengas que preguntar."
      />
      <MonthlyDebate />
    </div>
  )
}
