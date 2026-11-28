'use client'

import { Check, ChevronRight, SendHorizontal } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createContext, useContext, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useBoxes, useProposals, useRules, useStatus, useSubscriptions } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES } from '@/core/pets'
import type { Proposal, WorkerPetType } from '@/core/types'
import { cn } from '@/lib/utils'
import { IconTile } from '@/components/common'

const PanelContext = createContext<{ open: boolean; setOpen: (open: boolean) => void } | null>(null)

export function BeloBotPanelProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const value = useMemo(() => ({ open, setOpen }), [open])
  return (
    <PanelContext.Provider value={value}>
      {children}
      <BeloBotPanel open={open} onOpenChange={setOpen} />
    </PanelContext.Provider>
  )
}

export function useBeloBotPanel() {
  const ctx = useContext(PanelContext)
  if (!ctx) throw new Error('useBeloBotPanel must be used inside BeloBotPanelProvider')
  return ctx
}

export function useBeloBotMessage() {
  const { data: proposals = [] } = useProposals()
  const { data: status } = useStatus()
  const pending = proposals.filter((p) => p.status === 'pending').length
  if (status?.paused) return 'Tus pets están en pausa. Cuando los reactives, sigo revisando tu pago de $500.'
  if (pending > 0) return 'Llegó tu pago de $500. Tus pets ya revisaron qué hacer. Esto te propongo 👇'
  return 'Listo, ya decidiste todo lo de tu pago de hoy. Tus pets siguen atentos.'
}

const TASKS: Record<WorkerPetType, string> = {
  taxie: 'Separar los impuestos de tu pago',
  piggie: 'Buscar plata quieta para que rinda',
  spike: 'Revisar cobros duplicados o raros',
}

const STATUS_LABEL: Record<Proposal['status'], { label: string; className: string }> = {
  pending: { label: 'Pendiente', className: 'bg-warning text-black' },
  approved: { label: 'Hecho', className: 'bg-primary text-primary-foreground' },
  rejected: { label: 'Rechazado', className: 'bg-tile text-muted-foreground' },
}

type ChatMsg = { from: 'user' | 'bot'; pet?: WorkerPetType; text: string }

const QUICK: { label: string; pet?: WorkerPetType; icon: string }[] = [
  { label: 'Analizar ahorro', pet: 'piggie', icon: '🐷' },
  { label: 'Calcular impuestos', pet: 'taxie', icon: '🐱' },
  { label: 'Auditar suscripciones', pet: 'spike', icon: '🐶' },
  { label: 'Resumen de reglas', icon: '📋' },
]

/** Belo Bot routes the request to the right pet. Deterministic for the demo; an LLM can replace `route` later. */
function useRouter_() {
  const { data: rules } = useRules()
  const { data: boxes = [] } = useBoxes()
  const { data: subs = [] } = useSubscriptions()
  const box = (id: string) => boxes.find((b) => b.id === id)?.amount ?? 0

  return (text: string): ChatMsg => {
    const t = text.toLowerCase()
    if (!rules) return { from: 'bot', text: 'Dame un segundo, estoy leyendo tus reglas.' }
    if (/ahorr|rend|piggie|guardar/.test(t))
      return {
        from: 'bot',
        pet: 'piggie',
        text: `Se lo pasé a Piggie. Tienes ${formatUSDShort(box('disponible'))} libres y ${formatUSDShort(box('rendimiento'))} rindiendo. Su regla: mantener al menos ${formatUSDShort(rules.piggie.minFree)} libres y mover hasta ${formatUSDShort(rules.piggie.maxToYield)} por pago (modo ${rules.piggie.mode}). Nada se mueve sin tu sí.`,
      }
    if (/impuest|tax|fiscal|separ/.test(t))
      return {
        from: 'bot',
        pet: 'taxie',
        text: `Se lo pasé a Taxie. Separa ${rules.taxie.percent}% de cada pago. Llevas ${formatUSDShort(box('impuestos'))} guardados para impuestos. Es una estimación, no asesoría fiscal.`,
      }
    if (/suscrip|cobro|spike|tarjeta|duplic/.test(t)) {
      const dup = subs.filter((s) => s.chargesThisMonth > 1).length
      const unused = subs.filter((s) => s.daysSinceLastUse >= 60).length
      return {
        from: 'bot',
        pet: 'spike',
        text: `Se lo pasé a Spike. Vigila ${subs.length} suscripciones: ${dup} con cobro duplicado y ${unused} sin uso en 60 días. Si quieres congelar o cancelar algo, te lo propone para que lo apruebes.`,
      }
    }
    if (/regla|resumen|config/.test(t))
      return {
        from: 'bot',
        text: `Tus reglas: Taxie separa ${rules.taxie.percent}% de cada pago. Piggie deja ${formatUSDShort(rules.piggie.minFree)} libres y mueve hasta ${formatUSDShort(rules.piggie.maxToYield)}. Spike avisa de cobros duplicados${rules.spike.unused ? ', suscripciones sin uso' : ''}${rules.spike.unusual ? ' y gastos raros' : ''}. Puedes cambiarlas en Configuración.`,
      }
    return {
      from: 'bot',
      text: 'Puedo pasarle tu pedido a Piggie (ahorro), Taxie (impuestos) o Spike (suscripciones). Para cambiar una regla, ve a Configuración: ahí eliges con un toque.',
    }
  }
}

function BeloBotPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: proposals = [] } = useProposals()
  const message = useBeloBotMessage()
  const router = useRouter()
  const route = useRouter_()
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [draft, setDraft] = useState('')

  const ask = (text: string) => {
    if (!text.trim()) return
    setChat((c) => [...c, { from: 'user', text }, route(text)])
    setDraft('')
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90dvh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-3xl border-border bg-card md:bottom-6 md:rounded-3xl"
      >
        <SheetHeader className="flex-row items-center gap-3 p-5 pb-3">
          <IconTile icon="belo" size="lg" />
          <div>
            <SheetTitle className="text-lg font-bold">Belo Bot</SheetTitle>
            <SheetDescription className="flex items-center gap-1.5">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              Orquestando 3 pets · Tu agente general
            </SheetDescription>
          </div>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-5 pb-6">
          <p className="rounded-2xl rounded-tl-sm bg-violet p-4 text-base leading-relaxed font-medium text-white">
            {message}
          </p>

          <div className="grid grid-cols-2 gap-2">
            {QUICK.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => ask(q.label)}
                className="flex items-center gap-2 rounded-xl border border-border bg-tile px-3 py-2.5 text-left text-sm font-medium outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
              >
                <span aria-hidden>{q.icon}</span>
                {q.label}
              </button>
            ))}
          </div>

          {chat.length > 0 ? (
            <ul className="flex flex-col gap-3" aria-live="polite">
              {chat.map((m, i) =>
                m.from === 'user' ? (
                  <li key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">
                    {m.text}
                  </li>
                ) : (
                  <li key={i} className="flex max-w-[92%] items-start gap-2">
                    <IconTile icon={m.pet ?? 'belo'} size="sm" />
                    <p className="rounded-2xl rounded-tl-sm bg-tile px-4 py-2.5 text-sm leading-relaxed">{m.text}</p>
                  </li>
                ),
              )}
            </ul>
          ) : (
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Le pasé cada tarea a</h3>
              <ul className="mt-3 flex flex-col gap-2">
                {(['taxie', 'piggie', 'spike'] as const).map((type) => {
                  const proposal = proposals.find((p) => p.petType === type)
                  const s = proposal ? STATUS_LABEL[proposal.status] : null
                  return (
                    <li key={type} className="flex items-center gap-3 rounded-2xl bg-tile/60 p-3">
                      <IconTile icon={type} size="sm" className="bg-tile" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{ACTOR_NAMES[type]}</p>
                        <p className="truncate text-xs text-muted-foreground">{TASKS[type]}</p>
                      </div>
                      <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold', s?.className ?? 'bg-tile text-muted-foreground')}>
                        {s?.label ?? 'Sin tareas'}
                      </span>
                    </li>
                  )
                })}
                <li className="flex items-center gap-3 rounded-2xl bg-tile/60 p-3">
                  <IconTile icon="auditor" size="sm" className="bg-tile" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Auditor</p>
                    <p className="truncate text-xs text-muted-foreground">Revisó cada propuesta contra tus topes</p>
                  </div>
                  <Check className="size-4 text-auditor-text" aria-label="Revisado" />
                </li>
              </ul>
            </div>
          )}

          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              ask(draft)
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Pídele algo a Belo Bot…"
              aria-label="Mensaje para Belo Bot"
              className="h-12 flex-1 rounded-full border border-border bg-tile px-4 text-sm outline-none placeholder:text-tertiary focus-visible:ring-3 focus-visible:ring-ring/60"
            />
            <button
              type="submit"
              aria-label="Enviar"
              className="flex size-12 items-center justify-center rounded-full bg-violet text-white outline-none hover:bg-violet-dark focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <SendHorizontal className="size-5" />
            </button>
          </form>

          <Button
            className="h-14 w-full text-base font-semibold"
            onClick={() => {
              onOpenChange(false)
              router.push('/#por-aprobar')
            }}
          >
            Ver lo que espera tu sí
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
