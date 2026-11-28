import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { PetsGrid } from '@/features/pets/pets-grid'

export const metadata: Metadata = { title: 'Tus Belopets · belo' }

export default function PetsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Tus Belopets" subtitle="Elige quién trabaja para ti. Ninguno mueve dinero sin tu sí." />
      <PetsGrid />
    </div>
  )
}
