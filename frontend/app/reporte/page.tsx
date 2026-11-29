import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { MonthlyDebate } from '@/features/debate/monthly-debate'

export const metadata: Metadata = { title: 'Tu mes con tus pets · belo' }

/** Tu mes con tus pets: totales calculados por código y el debate de los pets sobre ellos. */
export default function ReportPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Tu mes con tus pets" subtitle="Tus pets debaten tus números y te entregan el reporte. Las cifras son tuyas; ellos solo las comentan." />
      <MonthlyDebate />
    </div>
  )
}
