import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { PetSettings } from '@/features/settings/pet-settings'

export const metadata: Metadata = { title: 'Configuración · Belopets' }

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Configuración" subtitle="Las reglas de cada pet y los ajustes generales. Toca una opción y se guarda sola." />
      <PetSettings />
    </div>
  )
}
