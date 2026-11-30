'use client'

import { Check, ChevronRight, ListChecks, Phone, SendHorizontal } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createContext, useContext, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  api,
  useBoxes,
  useCustomPets,
  useMovements,
  useProposals,
  useRules,
  useMemory,
  useSettings,
  useStatus,
  useSubscriptions,
  useTools,
} from '@/core/hooks/use-belopets'
import { USE_MOCK } from '@/core/config'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES, PET_IMAGES } from '@/core/pets'
import type { CustomPet, Proposal, WorkerPetType } from '@/core/types'
import { cn } from '@/lib/utils'
import { IconTile } from '@/components/common'
import { CallScreen } from '@/features/belo-bot/call/call-screen'
import { primeCallAudio } from '@/features/belo-bot/call/voice-call'

const PanelContext = createContext<{
  open: boolean
  setOpen: (open: boolean) => void
  /** Abre la llamada con Pulpi desde cualquier pantalla. */
  startCall: () => void
} | null>(null)

export function BeloBotPanelProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [calling, setCalling] = useState(false)
  const value = useMemo(
    () => ({
      open,
      setOpen,
      startCall: () => {
        primeCallAudio() // still inside the tap: phones only unlock audio here
        setOpen(false)
        setCalling(true)
      },
    }),
    [open],
  )
  return (
    <PanelContext.Provider value={value}>
      {children}
      <BeloBotPanel open={open} onOpenChange={setOpen} />
      <CallHost open={calling} onOpenChange={setCalling} />
    </PanelContext.Provider>
  )
}

/** La llamada vive aquí (no dentro del panel) para abrirse desde el Chat, el panel o la barra. */
function CallHost({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const route = useRouter_()
  // Sin backend: las mismas respuestas, pero Pulpi no abre siempre igual.
  const spins = useRef(0)
  const opener = () => ['', 'Claro. ', 'Va, te cuento. ', 'Mira: '][spins.current++ % 4]
  return <CallScreen open={open} onOpenChange={onOpenChange} fallback={(t) => opener() + route(t).text} />
}

export function useBeloBotPanel() {
  const ctx = useContext(PanelContext)
  if (!ctx) throw new Error('useBeloBotPanel must be used inside BeloBotPanelProvider')
  return ctx
}

export function useBeloBotMessage() {
  const { data: proposals = [], isLoading } = useProposals()
  const { data: status } = useStatus()
  if (isLoading) return 'Dame un segundo, estoy revisando tus propuestas.'
  const pending = proposals.filter((p) => p.status === 'pending').length
  if (status?.paused) return 'Tus pets están en pausa. Cuando los reactives, sigo revisando tu pago de $500.'
  if (pending > 0) return 'Llegó tu pago de $500. Tus pets ya revisaron qué hacer. Esto te propongo:'
  return 'Listo, ya decidiste todo lo de tu pago de hoy. Tus pets siguen atentos.'
}

const TASKS: Record<WorkerPetType, string> = {
  taxie: 'Separar los impuestos de tu pago',
  piggie: 'Buscar plata quieta para que rinda',
  spike: 'Revisar cobros duplicados o raros',
  pulpi: 'Organizar tus movimientos y hacer resúmenes',
}

const STATUS_LABEL: Record<Proposal['status'], { label: string; className: string }> = {
  pending: { label: 'Pendiente', className: 'bg-warning text-black' },
  approved: { label: 'Hecho', className: 'bg-primary text-primary-foreground' },
  rejected: { label: 'Rechazado', className: 'bg-tile text-muted-foreground' },
}

type ChatMsg = { from: 'user' | 'bot'; pet?: WorkerPetType; custom?: CustomPet; text: string }

const QUICK: { label: string; pet?: WorkerPetType }[] = [
  { label: 'Analizar ahorro', pet: 'piggie' },
  { label: 'Calcular impuestos', pet: 'taxie' },
  { label: 'Auditar suscripciones', pet: 'spike' },
  { label: 'Resumen de reglas' },
]

/** Belo Bot routes the request to the right pet. Deterministic for the demo; an LLM can replace `route` later. */
function useRouter_() {
  const { data: rules } = useRules()
  const { data: boxes = [] } = useBoxes()
  const { data: subs = [] } = useSubscriptions()
  const { data: customPets = [] } = useCustomPets()
  const { data: tools = [] } = useTools()
  const { data: movements = [] } = useMovements()
  const { data: status } = useStatus()
  const { data: memory = [] } = useMemory()
  const { data: proposals = [] } = useProposals()
  const { data: settings } = useSettings()
  const box = (id: string) => boxes.find((b) => b.id === id)?.amount ?? 0

  /** A custom Belopet answers only with what its tools let it read or propose. */
  const askCustom = (pet: CustomPet): ChatMsg => {
    if (!pet.enabled || status?.paused)
      return { from: 'bot', custom: pet, text: `${pet.name} está apagado. Enciéndelo en Mis pets y le paso tu pedido.` }
    const facts = pet.tools.map((id) => {
      if (id === 'leer_saldo')
        return `Tienes ${formatUSDShort(box('disponible'))} libres y ${formatUSDShort(box('impuestos') + box('rendimiento'))} reservados.`
      if (id === 'leer_movimientos') {
        const last = movements[0]
        return last ? `Tu último movimiento fue "${last.title}" por ${formatUSDShort(last.amount)}.` : 'Todavía no hay movimientos.'
      }
      if (id === 'detectar_suscripciones') {
        const dup = subs.filter((s) => s.chargesThisMonth > 1).length
        return `Veo ${subs.length} suscripciones, ${dup} con cobro duplicado este mes.`
      }
      if (id === 'enviar_aviso') return 'Te aviso cuando algo merezca tu atención.'
      const tool = tools.find((x) => x.id === id)
      return tool ? `Puedo proponerte "${tool.name.toLowerCase()}" hasta ${formatUSDShort(pet.maxPerMove)}, y tú decides con Aprobar.` : ''
    })
    return { from: 'bot', custom: pet, text: `Se lo pasé a ${pet.name}. ${facts.filter(Boolean).join(' ')}` }
  }

  return (text: string): ChatMsg => {
    const t = text.toLowerCase()
    const custom = customPets.find((p) => t.includes(p.name.toLowerCase()))
    if (custom) return askCustom(custom)
    if (!rules) return { from: 'bot', text: 'Dame un segundo, estoy leyendo tus reglas.' }
    if (/^\s*(hola|buen[oa]s|hey|qu[eé] tal|gracias)/.test(t))
      return { from: 'bot', text: `¡Hola${settings ? `, ${settings.name}` : ''}! Soy Pulpi. Pregúntame por tu saldo, tus suscripciones o lo que tienes por aprobar.` }
    if (/pendiente|por aprobar|propuesta/.test(t)) {
      const pending = proposals.filter((p) => p.status === 'pending' && !p.auditorBlocked)
      return {
        from: 'bot',
        text: pending.length
          ? `Tienes ${pending.length} por aprobar: ${pending.map((p) => `${ACTOR_NAMES[p.petType]} quiere ${p.title.charAt(0).toLowerCase()}${p.title.slice(1)}`).join('; ')}. Nada se mueve hasta que tú toques Aprobar.`
          : 'No tienes nada por aprobar. Te aviso cuando tus pets propongan algo.',
      }
    }
    if (/cu[aá]nto tengo|saldo|libre|disponible/.test(t))
      return { from: 'bot', text: `Tienes ${formatUSDShort(box('disponible'))} libres, ${formatUSDShort(box('impuestos'))} para impuestos y ${formatUSDShort(box('rendimiento'))} rindiendo.` }
    if (/qu[eé] sabes de m[ií]|me conoces|qu[eé] recuerdas/.test(t))
      return {
        from: 'bot',
        text: memory.length
          ? `Esto sé de ti: ${memory.slice(0, 3).map((m) => m.fact).join(' ')} Puedes borrar cualquier dato en Lo que Pulpi sabe de ti.`
          : 'Todavía no recuerdo nada de ti.',
      }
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
    const mine = customPets.length ? ` También a tus Belopets: ${customPets.map((p) => p.name).join(', ')}. Solo escribe su nombre.` : ''
    return {
      from: 'bot',
      text: `Puedo pasarle tu pedido a Piggie (ahorro), Taxie (impuestos) o Spike (suscripciones).${mine} Para cambiar una regla, ve a Configuración: ahí eliges con un toque.`,
    }
  }
}

function CustomAvatar({ pet }: { pet: CustomPet }) {
  return (
    <span
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl p-1.5"
      style={{ backgroundImage: 'linear-gradient(315deg, #7C3AED, #5D18D1)' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pet.icon} alt="" className="size-full object-contain" />
    </span>
  )
}

function BeloBotPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: proposals = [] } = useProposals()
  const message = useBeloBotMessage()
  const router = useRouter()
  const route = useRouter_()
  const { data: customPets = [] } = useCustomPets()
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [draft, setDraft] = useState('')
  const { startCall } = useBeloBotPanel()

  const ask = (text: string) => {
    if (!text.trim()) return
    setChat((c) => [...c, { from: 'user', text }, route(text)])
    setDraft('')
  }

  /** Free text goes to the backend's Belo Bot turn (real balances; it never approves). Mock or error: local router. */
  const askFree = async (text: string) => {
    if (!text.trim()) return
    setDraft('')
    if (USE_MOCK) return ask(text)
    setChat((c) => [...c, { from: 'user', text }])
    let reply: ChatMsg
    try {
      reply = { from: 'bot', text: (await api.voiceTurn({ text })).replyText }
    } catch {
      reply = route(text)
    }
    setChat((c) => [...c, reply])
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90dvh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-3xl border-border bg-card md:bottom-6 md:rounded-3xl"
      >
        <SheetHeader className="flex-row items-center gap-3 p-5 pb-3">
          <IconTile icon="belo" size="lg" />
          <div className="flex-1">
            <SheetTitle className="text-lg font-bold">Pulpi</SheetTitle>
            <SheetDescription className="flex items-center gap-1.5">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              Belo Bot · Orquestando {4 + customPets.length} pets
            </SheetDescription>
          </div>
          <Button size="lg" className="rounded-xl" onClick={startCall}>
            <Phone aria-hidden />
            Llamar a Pulpi
          </Button>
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
                {q.pet ? (
                  <img src={PET_IMAGES[q.pet]} alt="" className="size-5 object-contain" />
                ) : (
                  <ListChecks className="size-5 text-muted-foreground" aria-hidden />
                )}
                {q.label}
              </button>
            ))}
            {customPets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => ask(`Pregúntale a ${p.name}`)}
                className="flex items-center gap-2 rounded-xl border border-dashed border-brand/60 bg-tile px-3 py-2.5 text-left text-sm font-medium outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.icon} alt="" className="size-5 object-contain" />
                <span className="truncate">Preguntar a {p.name}</span>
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
                    {m.custom ? <CustomAvatar pet={m.custom} /> : <IconTile icon={m.pet ?? 'belo'} size="sm" />}
                    <div className="rounded-2xl rounded-tl-sm bg-tile px-4 py-2.5 text-sm leading-relaxed">
                      <p className="mb-0.5 text-xs font-semibold text-muted-foreground">
                        Pulpi{m.custom ? ` · ${m.custom.name}` : m.pet ? ` · ${ACTOR_NAMES[m.pet]}` : ''}
                      </p>
                      <p>{m.text}</p>
                    </div>
                  </li>
                ),
              )}
            </ul>
          ) : (
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Le pasé cada tarea a</h3>
              <ul className="mt-3 flex flex-col gap-2">
                {(['taxie', 'piggie', 'spike', 'pulpi'] as const).map((type) => {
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
                {customPets.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-tile/60 p-3">
                    <CustomAvatar pet={p} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{p.job}</p>
                    </div>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        p.enabled ? 'bg-brand/25 text-white' : 'bg-tile text-muted-foreground',
                      )}
                    >
                      {p.enabled ? 'Listo' : 'Apagado'}
                    </span>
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
            </div>
          )}

          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void askFree(draft)
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Pídele algo a Pulpi…"
              aria-label="Mensaje para Pulpi"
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
              router.push('/chat#por-aprobar')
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
