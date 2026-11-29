'use client'

import { Calculator, Check, ChevronLeft, PiggyBank, ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { Button } from '@/components/ui/button'
import { ApprovalCard } from '@/features/approvals/approval-card'
import { api, useAction, usePets, useProposals, useStatus } from '@/core/hooks/use-belopets'
import { useNow } from '@/core/hooks/use-now'
import { ACTOR_NAMES } from '@/core/pets'
import type { WorkerPetType } from '@/core/types'
import { cn } from '@/lib/utils'
import { Chip, IconTile, SectionHeader } from '@/components/common'

const STEPS = ['Cuéntale a Pulpi', 'Tus pets se encargan', 'Revisa y aprueba'] as const

const GOALS: { label: string; pet: WorkerPetType; hint: string; icon: typeof PiggyBank }[] = [
  { label: 'Quiero ahorrar cada mes', pet: 'piggie', hint: 'Piggie busca plata quieta y la pone a rendir', icon: PiggyBank },
  { label: 'Separar mis impuestos', pet: 'taxie', hint: 'Taxie aparta 15% de cada pago', icon: Calculator },
  { label: 'Revisar mis suscripciones', pet: 'spike', hint: 'Spike caza cobros duplicados o sin uso', icon: ShieldCheck },
]

const TASKS: Record<WorkerPetType, string> = {
  taxie: 'Separar los impuestos de tu pago',
  piggie: 'Buscar plata quieta para que rinda',
  spike: 'Revisar cobros duplicados o raros',
  pulpi: 'Llevar tus cuentas al día, sin tocar un peso',
}

function routeGoal(text: string): WorkerPetType {
  const t = text.toLowerCase()
  if (/impuest|tax|fiscal|separ/.test(t)) return 'taxie'
  if (/suscrip|cobro|spike|tarjeta|duplic/.test(t)) return 'spike'
  return 'piggie'
}

/**
 * Flujo guiado paso a paso: una sola cosa por pantalla.
 * Paso 1: el usuario le cuenta a Pulpi qué quiere lograr.
 * Paso 2: los pets toman la tarea (solo se muestra, no se aprieta nada).
 * Paso 3: la propuesta del pet, para aprobar o rechazar.
 * Nada se mueve sin el sí del usuario.
 */
export function FlujoGuiado() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [goal, setGoal] = useState<WorkerPetType | null>(null)
  const [draft, setDraft] = useState('')
  const { data: proposals = [] } = useProposals()
  const { data: pets = [] } = usePets()
  const { data: status } = useStatus()
  const { mutate } = useSWRConfig()
  const run = useAction()
  const now = useNow()

  // Siempre la propuesta pendiente del pet elegido; si ya no hay pendiente, la
  // última decidida (para mostrar el "Hecho" con Deshacer). Antes se tomaba la
  // primera de la lista y el flujo se atoraba en "Ya decidiste".
  const goalProposals = goal ? proposals.filter((p) => p.petType === goal) : []
  const proposal = goalProposals.find((p) => p.status === 'pending') ?? goalProposals[0]
  const decided = proposal?.status === 'approved'

  const act = (fn: () => Promise<unknown>, ok?: string) =>
    run(async () => {
      try {
        await fn()
        if (ok) toast.success(ok)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Algo salió mal.')
      }
    })

  const choose = (pet: WorkerPetType) => {
    setGoal(pet)
    setStep(2)
  }

  const ask = (text: string) => {
    if (!text.trim()) return
    choose(routeGoal(text))
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <ol className="flex items-center gap-2" aria-label={`Paso ${step} de 3`}>
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col gap-1.5">
            <span
              aria-hidden
              className={cn('h-1.5 rounded-full', i + 1 <= step ? 'bg-primary' : 'bg-tile')}
            />
            <span className={cn('text-[11px] font-semibold', i + 1 === step ? 'text-foreground' : 'text-muted-foreground')}>
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      {step === 1 && (
        <section aria-labelledby="flujo-paso-1" className="flex flex-col gap-5">
          <p className="rounded-2xl rounded-tl-sm bg-violet p-4 text-base leading-relaxed font-medium text-white">
            Hola, soy Pulpi. Cuéntame qué quieres lograr con tu dinero y yo le paso la tarea al pet indicado. Nada se mueve
            sin tu sí.
          </p>
          <div className="flex flex-col gap-2">
            {GOALS.map((g) => (
              <button
                key={g.label}
                type="button"
                onClick={() => choose(g.pet)}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left outline-none hover:bg-tile/60 focus-visible:ring-3 focus-visible:ring-ring/60"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tile">
                  <g.icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{g.label}</span>
                  <span className="block text-xs text-muted-foreground">{g.hint}</span>
                </span>
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              ask(draft)
              setDraft('')
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="O escríbelo con tus palabras…"
              aria-label="Qué quieres lograr con tu dinero"
              className="h-12 flex-1 rounded-full border border-border bg-tile px-4 text-sm outline-none placeholder:text-tertiary focus-visible:ring-3 focus-visible:ring-ring/60"
            />
            <Button type="submit" className="h-12 rounded-full px-5">
              Seguir
            </Button>
          </form>
        </section>
      )}

      {step === 2 && goal && (
        <section aria-labelledby="flujo-paso-2" className="flex flex-col gap-5">
          <SectionHeader id="flujo-paso-2" title="Tus pets se encargan" />
          <ul className="flex flex-col gap-2">
            {(['taxie', 'piggie', 'spike'] as const).map((type) => (
              <li
                key={type}
                className={cn(
                  'flex items-center gap-3 rounded-2xl p-3',
                  type === goal ? 'border border-primary bg-card' : 'bg-tile/60',
                )}
              >
                <IconTile icon={type} size="sm" className="bg-tile" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{ACTOR_NAMES[type]}</p>
                  <p className="truncate text-xs text-muted-foreground">{TASKS[type]}</p>
                </div>
                {type === goal && <Chip tone="success">Se encarga</Chip>}
              </li>
            ))}
            <li className="flex items-center gap-3 rounded-2xl bg-tile/60 p-3">
              <IconTile icon="auditor" size="sm" className="bg-tile" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Auditor</p>
                <p className="truncate text-xs text-muted-foreground">Revisó cada propuesta contra tus topes</p>
              </div>
              <Check className="size-4 text-auditor-text" aria-label="Revisado" />
            </li>
          </ul>
          <div className="flex gap-2">
            <Button variant="outline" className="h-12" onClick={() => setStep(1)}>
              <ChevronLeft aria-hidden /> Cambiar pedido
            </Button>
            <Button className="h-12 flex-1 text-base font-semibold" onClick={() => setStep(3)}>
              Ver lo que propone
            </Button>
          </div>
        </section>
      )}

      {step === 3 && goal && (
        <section aria-labelledby="flujo-paso-3" className="flex flex-col gap-5">
          <SectionHeader id="flujo-paso-3" title="Revisa y aprueba" />
          {proposal && proposal.status === 'pending' ? (
            <>
              <ApprovalCard
                proposal={proposal}
                now={now}
                paused={Boolean(status?.paused)}
                petEnabled={pets.find((pet) => pet.type === goal)?.enabled ?? true}
                onApprove={() => act(() => api.approve(proposal.id))}
                onReject={() => act(() => api.reject(proposal.id), 'Rechazado. No se movió nada.')}
                onUndo={() => act(() => api.undo(proposal.id), 'Deshecho. Todo volvió a como estaba.')}
              />
              <Button variant="outline" className="h-12" onClick={() => setStep(2)}>
                <ChevronLeft aria-hidden /> Volver a tus pets
              </Button>
            </>
          ) : decided && proposal ? (
            <>
              <ApprovalCard
                proposal={proposal}
                now={now}
                paused={Boolean(status?.paused)}
                petEnabled={pets.find((pet) => pet.type === goal)?.enabled ?? true}
                onApprove={() => act(() => api.approve(proposal.id))}
                onReject={() => act(() => api.reject(proposal.id), 'Rechazado. No se movió nada.')}
                onUndo={() => act(() => api.undo(proposal.id), 'Deshecho. Todo volvió a como estaba.')}
              />
              <div className="flex gap-2">
                <Button className="h-12 flex-1" onClick={() => router.push('/')}>
                  Volver a Cartera
                </Button>
                <Button variant="outline" className="h-12" onClick={() => router.push('/historial')}>
                  Ver historial
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
                <p className="text-base font-semibold">Tus pets ya revisaron todo</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Por aquí no hay nada nuevo que proponerte. Simula un pago entrante y tus pets te proponen de nuevo
                  en seguida.
                </p>
                <Button
                  className="h-12"
                  onClick={() =>
                    act(async () => {
                      await api.simulateIncome()
                      await mutate((key) => typeof key === 'string' && key.startsWith('/'))
                    }, 'Listo. Tus pets ya tienen un pago nuevo para repartir.')
                  }
                >
                  Simular pago entrante
                </Button>
                <Button variant="outline" className="h-12" onClick={() => router.push('/chat')}>
                  Ir al Chat
                </Button>
              </div>
              <Button
                variant="outline"
                className="h-12"
                onClick={() => {
                  setGoal(null)
                  setStep(1)
                }}
              >
                Empezar de nuevo
              </Button>
            </>
          )}
        </section>
      )}
    </div>
  )
}
