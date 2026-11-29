import type { Metadata } from 'next'
import Link from 'next/link'
import { Brain } from 'lucide-react'
import { Card, PageHeader } from '@/components/common'
import { buttonVariants } from '@/components/ui/button'
import { PetSettings } from '@/features/settings/pet-settings'

export const metadata: Metadata = { title: 'Configuración · Belopets' }

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Configuración" subtitle="Las reglas de cada pet y los ajustes generales. Toca una opción y se guarda sola." />
      <PetSettings />
      <Card as="section" padding="lg" className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Brain className="size-5 shrink-0 text-tertiary" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Lo que Pulpi sabe de ti</h2>
          <p className="mt-1 text-sm text-muted-foreground">Mira qué aprendió de cómo usas la app y borra lo que no quieras que recuerde.</p>
        </div>
        <Link href="/memoria" className={buttonVariants({ variant: 'outline' })}>
          Ver y borrar
        </Link>
      </Card>
    </div>
  )
}
