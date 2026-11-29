import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { BoxesList } from '@/features/boxes/boxes-list'
import { BoxesSummary } from '@/features/boxes/boxes-summary'
import { AntExpenses } from '@/features/home/ant-expenses'
import { UpcomingCharges } from '@/features/home/upcoming-charges'

export const metadata: Metadata = { title: 'Tus cajitas · belo' }

export default function BoxesPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Tus cajitas"
        subtitle="Tu plata, separada por destino. Nada se mueve sin tu sí."
      />
      <BoxesSummary />
      <BoxesList />
      <AntExpenses />
      <UpcomingCharges />
    </div>
  )
}
