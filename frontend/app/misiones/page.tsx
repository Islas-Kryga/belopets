import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { MissionsView } from '@/features/missions/missions-view'

export const metadata: Metadata = { title: 'Misiones · belo' }

export default function MissionsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Misiones" subtitle="Pequeños hábitos que te dan XP. Ninguno te pide mover plata." />
      <MissionsView />
    </div>
  )
}
