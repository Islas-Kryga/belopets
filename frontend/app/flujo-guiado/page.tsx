import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { FlujoGuiado } from '@/features/flujo-guiado/flujo-guiado'

export const metadata: Metadata = { title: 'Empezar · Belopets' }

export default function FlujoGuiadoPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Empezar" subtitle="Una cosa a la vez: cuéntale a Pupi, tus pets se encargan y tú apruebas." />
      <FlujoGuiado />
    </div>
  )
}
