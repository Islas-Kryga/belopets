'use client'

import { Calculator, ClipboardList, MessageCircle, Phone, PiggyBank, SendHorizontal, ShieldCheck } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useBeloBotMessage, useBeloBotPanel } from './belo-bot-panel'
import { PendingProposals } from '@/features/approvals/pending-proposals'
import { USE_MOCK } from '@/core/config'
import {
  api,
  useBoxes,
  useCustomPets,
  useMovements,
  useRules,
  useMemory,
  useStatus,
  useSubscriptions,
  useTools,
} from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import { ACTOR_NAMES } from '@/core/pets'
import type { CustomPet, WorkerPetType } from '@/core/types'
import { Card, IconTile } from '@/components/common'

type ChatMsg = { from: 'user' | 'bot'; pet?: WorkerPetType; custom?: CustomPet; text: string }

const QUICK: { label: string; pet?: WorkerPetType; icon: React.ReactNode }[] = [
  { label: 'Analizar ahorro', pet: 'piggie', icon: <PiggyBank className="size-4" aria-hidden /> },
  { label: 'Calcular impuestos', pet: 'taxie', icon: <Calculator className="size-4" aria-hidden /> },
  { label: 'Auditar suscripciones', pet: 'spike', icon: <ShieldCheck className="size-4" aria-hidden /> },
  { label: 'Resumen de reglas', icon: <ClipboardList className="size-4" aria-hidden /> },
  { label: 'Preguntar a Pulpi', icon: <MessageCircle className="size-4" aria-hidden /> },
]

/**
 * Belo Bot routes the request to the right pet. Same keyword routing and answers
 * as the slide-over panel (belo-bot-panel.tsx); an LLM can replace `route` later.
 */
function useChatRoute() {
  const { data: rules } = useRules()
  const { data: boxes = [] } = useBoxes()
  const { data: subs = [] } = useSubscriptions()
  const { data: customPets = [] } = useCustomPets()
  const { data: tools = [] } = useTools()
  const { data: movements = [] } = useMovements()
  const { data: status } = useStatus()
  const { data: memory = [] } = useMemory()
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
    const last = movements[0]
    const mine = customPets.length ? ` También a tus Belopets: ${customPets.map((p) => p.name).join(', ')}. Solo escribe su nombre.` : ''
    return {
      from: 'bot',
      text: `Tienes ${formatUSDShort(box('disponible'))} libres, ${formatUSDShort(box('impuestos'))} para impuestos y ${formatUSDShort(box('rendimiento'))} rindiendo. Vigilo ${subs.length} suscripciones${last ? ` y tu último movimiento fue "${last.title}" por ${formatUSDShort(last.amount)}` : ''}. Puedo pasarle tu pedido a Piggie (ahorro), Taxie (impuestos) o Spike (suscripciones).${mine}`,
    }
  }
}

/** Pulpi te busca: lo que tus pets hicieron hoy, con tus números reales, y dos preguntas listas para tocar. */
function TodayActivity({ onAsk }: { onAsk: (q: string) => void }) {
  const { data: movements = [] } = useMovements()
  const now = new Date()
  const today = movements.filter((m) => {
    if (m.status !== 'done') return false
    const d = new Date(m.createdAt)
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  })
  if (today.length === 0) return null
  const entered = today.filter((m) => m.direction === 'in').reduce((s, m) => s + m.amount, 0)
  const left = today.filter((m) => m.direction === 'out').reduce((s, m) => s + m.amount, 0)
  return (
    <Card padding="lg" aria-label="Lo que tus pets hicieron hoy">
      <p className="font-semibold">Hoy tus pets hicieron {today.length} {today.length === 1 ? 'cosa' : 'cosas'}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {entered > 0 ? `Entró ${formatUSDShort(entered)}` : ''}
        {entered > 0 && left > 0 ? ' · ' : ''}
        {left > 0 ? `Salió ${formatUSDShort(left)}` : ''}
        {entered === 0 && left === 0 ? 'Todo quedó registrado en tu historial.' : ''}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onAsk('¿Qué hicieron hoy mis pets?')}
          className="rounded-full border border-border bg-tile px-3 py-2 text-sm font-medium outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          ¿Qué hicieron hoy mis pets?
        </button>
        <button
          type="button"
          onClick={() => onAsk('¿Cuánto llevo ahorrado este mes?')}
          className="rounded-full border border-border bg-tile px-3 py-2 text-sm font-medium outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          ¿Cuánto llevo ahorrado este mes?
        </button>
      </div>
    </Card>
  )
}

/** Full-page chat with Belo Bot (Pulpi): message list, quick actions and input. Con initialQuestion, la pregunta llega ya enviada (desde una gráfica). */
export function ChatView({ initialQuestion }: { initialQuestion?: string }) {
  const message = useBeloBotMessage()
  const { startCall } = useBeloBotPanel()
  const route = useChatRoute()
  const { data: customPets = [] } = useCustomPets()
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chat.length])

  const ask = (text: string) => {
    if (!text.trim()) return
    setChat((c) => [...c, { from: 'user', text }, route(text)])
    setDraft('')
  }

  /** Free text: the backend's Pulpi (real numbers, understands follow-ups; never approves). Mock or error: local router. */
  const askFree = async (text: string) => {
    if (!text.trim()) return
    if (USE_MOCK) return ask(text)
    setDraft('')
    const history = chat.flatMap((m, i) => (m.from === 'user' && chat[i + 1]?.from === 'bot' ? [{ persona: m.text, pupi: chat[i + 1].text }] : [])).slice(-6)
    setChat((c) => [...c, { from: 'user', text }])
    let reply: ChatMsg
    try {
      reply = { from: 'bot', text: (await api.voiceTurn({ text, history })).replyText }
    } catch {
      reply = route(text)
    }
    setChat((c) => [...c, reply])
  }

  /** La pregunta que llega en la URL (desde una gráfica) se envía sola, una sola vez. */
  const askedRef = useRef(false)
  useEffect(() => {
    if (initialQuestion && !askedRef.current) {
      askedRef.current = true
      void askFree(initialQuestion)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        {/* Pulpi respira: brillo suave + flotación, como los pets en sus tarjetas. */}
        <motion.span className="relative shrink-0" aria-hidden>
          <motion.span
            className="absolute inset-0 rounded-2xl bg-violet/50 blur-xl"
            animate={reduceMotion ? undefined : { opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.span
            className="relative block"
            animate={reduceMotion ? undefined : { y: [0, -4, 0], scale: [1, 1.05, 1] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <IconTile icon="belo" size="lg" />
          </motion.span>
        </motion.span>
        <div className="rounded-2xl rounded-tl-sm bg-violet p-4 text-base leading-relaxed font-medium text-white">
          <p className="mb-0.5 text-xs font-semibold text-white/70">Belo Bot · Pulpi</p>
          <p>{message}</p>
        </div>
      </div>

      {/* Modo llamada: hablas, Pulpi responde con voz (IA). La voz nunca aprueba: tú tocas Aprobar. */}
      <TodayActivity onAsk={(q) => void askFree(q)} />
      <button
        type="button"
        onClick={startCall}
        className="flex items-center gap-3 rounded-2xl border border-violet/40 bg-violet/10 p-4 text-left outline-none hover:bg-violet/20 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-violet text-white">
          <Phone className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Llamar a Pulpi</span>
          <span className="block text-sm text-muted-foreground">
            Pregúntale de tu plata en voz alta. Voz generada por IA; para mover dinero, tocas Aprobar.
          </span>
        </span>
      </button>

      {/* La propuesta, aquí mismo, compacta: título, montos y Aprobar/Rechazar. */}
      <PendingProposals compact />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {QUICK.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => ask(q.label)}
            className="flex items-center gap-2 rounded-xl border border-border bg-tile px-3 py-2.5 text-left text-sm font-medium outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            <span className="shrink-0 text-primary" aria-hidden>
              {q.icon}
            </span>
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
            <img src={p.icon} alt="" className="size-5 shrink-0 object-contain" />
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
                {m.custom ? (
                  <span
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl p-1.5"
                    style={{ backgroundImage: 'linear-gradient(315deg, #7C3AED, #5D18D1)' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.custom.icon} alt="" className="size-full object-contain" />
                  </span>
                ) : (
                  <IconTile icon={m.pet ?? 'belo'} size="sm" />
                )}
                <div className="rounded-2xl rounded-tl-sm bg-tile px-4 py-2.5 text-sm leading-relaxed">
                  <p className="mb-0.5 text-xs font-semibold text-muted-foreground">
                    Belo Bot{m.custom ? ` · ${m.custom.name}` : m.pet ? ` · ${ACTOR_NAMES[m.pet]}` : ''}
                  </p>
                  <p>{m.text}</p>
                </div>
              </li>
            ),
          )}
          <div ref={endRef} aria-hidden />
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Escríbele en tus palabras: Belo Bot le pasa tu pedido al pet que corresponde y te muestra qué propone antes de mover nada.
        </p>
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
          placeholder="Pídele algo a Belo Bot…"
          aria-label="Mensaje para Belo Bot"
          className="h-12 flex-1 rounded-full border border-border bg-tile px-4 text-sm outline-none placeholder:text-tertiary focus-visible:ring-3 focus-visible:ring-ring/60"
        />
        <button
          type="submit"
          aria-label="Enviar"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet text-white outline-none hover:bg-violet-dark focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <SendHorizontal className="size-5" />
        </button>
      </form>
    </div>
  )
}
