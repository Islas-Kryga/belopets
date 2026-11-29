import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { FlujoGuiado } from '@/features/flujo-guiado/flujo-guiado'

export const metadata: Metadata = { title: 'Empezar · Belopets' }

export default function FlujoGuiadoPage() {
  return (
    <div className="flex flex-col gap-8 md:min-h-[calc(100dvh-10rem)] md:justify-center">
      <PageHeader title="Empezar" subtitle="Una cosa a la vez: cuéntale a Pulpi, tus pets se encargan y tú apruebas." />
      <FlujoGuiado />
    </div>
  )
}
