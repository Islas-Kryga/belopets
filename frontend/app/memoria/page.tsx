import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { MemoryList } from '@/features/settings/memory-list'

export const metadata: Metadata = { title: 'Lo que Pulpi sabe de ti · belo' }

export default function MemoryPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Lo que Pulpi sabe de ti"
        subtitle="Pulpi lo aprende de cómo usas la app para responderte mejor. Nunca lo usa para mover dinero. Borra lo que quieras."
      />
      <MemoryList />
    </div>
  )
}
