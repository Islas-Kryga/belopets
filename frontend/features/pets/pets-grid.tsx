'use client'

import { Check, ChevronRight, Lock, Plus, X } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { PetHeroCard } from '@/features/pets/pet-hero-card'
import { Switch } from '@/components/ui/switch'
import { api, useAction, useBoxes, usePets, useProposals, useStatus, useSubscriptions } from '@/core/hooks/use-belopets'
import type { Pet, WorkerPetType } from '@/core/types'
import { Card, Chip, IconTile, Overline } from '@/components/common'

function PetPanel({ pet }: { pet: Pet }) {
  const run = useAction()
  return (
    <Card className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div>
          <Overline className="mb-1.5">Qué hace</Overline>
          <ul className="flex flex-col gap-1">
            {pet.can.map((c) => (
              <li key={c} className="flex gap-1.5">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <Overline className="mb-1.5">Qué no hace</Overline>
          <ul className="flex flex-col gap-1">
            {pet.cannot.map((c) => (
              <li key={c} className="flex gap-1.5 text-muted-foreground">
                <X className="mt-0.5 size-4 shrink-0 text-negative" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3">
        <label className="flex items-center gap-2.5 text-sm font-medium">
          <Switch
            checked={pet.enabled}
            onCheckedChange={() =>
              run(async () => {
                const p = await api.togglePet(pet.type)
                toast(p.enabled ? `${p.name} está encendido.` : `${p.name} está apagado. No propondrá nada.`)
              })
            }
          />
          Encendido
        </label>
        <Link
          href={`/configuracion#${pet.type}`}
          className="inline-flex items-center text-sm font-medium text-primary hover:underline"
        >
          Configurar <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  )
}

export function PetsGrid() {
  const { data: pets = [] } = usePets()
  const { data: proposals = [] } = useProposals()
  const { data: boxes = [] } = useBoxes()
  const { data: subs = [] } = useSubscriptions()
  const { data: status } = useStatus()
  const paused = Boolean(status?.paused)

  const boxAmount = (id: string) => boxes.find((b) => b.id === id)?.amount ?? 0
  const keyData: Record<WorkerPetType, { value: number; label: string; format?: 'int' }> = {
    piggie: { value: boxAmount('rendimiento'), label: 'rindiendo' },
    taxie: { value: boxAmount('impuestos'), label: 'separados' },
    spike: { value: subs.length, label: 'suscripciones vigiladas', format: 'int' },
  }

  const workers = pets.filter((p): p is Pet & { type: WorkerPetType } => p.type !== 'auditor')
  const auditor = pets.find((p) => p.type === 'auditor')

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {workers.map((pet) => (
          <div key={pet.type} className="flex flex-col gap-3">
            <PetHeroCard
              type={pet.type}
              name={pet.name}
              job={pet.job}
              keyValue={keyData[pet.type].value}
              keyLabel={keyData[pet.type].label}
              keyFormat={keyData[pet.type].format === 'int' ? 'int' : 'usd'}
              active={pet.enabled}
              paused={paused}
              limit={pet.maxPerMove}
              pendingCount={proposals.filter((p) => p.petType === pet.type && p.status === 'pending').length}
            />
            <PetPanel pet={pet} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {auditor ? (
          <Card padding="lg" className="flex items-start gap-4">
            <IconTile icon="auditor" size="lg" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Auditor</h2>
                <Chip tone="auditor" size="sm" icon={<Lock aria-hidden />}>
                  Siempre activo
                </Chip>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{auditor.description}</p>
            </div>
          </Card>
        ) : null}
        <Card variant="dashed" padding="lg" className="flex items-center gap-4 text-muted-foreground">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-tile">
            <Plus className="size-6" aria-hidden />
          </span>
          <div>
            <h2 className="font-semibold text-foreground">Próximamente: más pets</h2>
            <p className="text-sm">Pets nuevos creados con herramientas seguras definidas por belo.</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
