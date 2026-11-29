'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Award,
  Ban,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  Flame,
  Inbox,
  LoaderCircle,
  Lock,
  Pause,
  PenLine,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  TriangleAlert,
  Undo2,
  UserRound,
} from 'lucide-react'
import { Card, Chip, McpBadge } from '@/components/common'
import { Button, buttonVariants } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { formatUSD } from '@/core/format'
import { ACTOR_NAMES, PET_COLORS, PET_IMAGES } from '@/core/pets'
import type { PetType } from '@/core/types'
import { cn } from '@/lib/utils'
import {
  BALANCE,
  DEBATE,
  MONTH,
  PETS,
  PROPOSALS,
  RECEIPTS,
  STREAK,
  UPCOMING,
  USER,
  type DraftProposal,
  type Receipt,
  type Risk,
} from './data'
import { B, usePaused } from './shell'

// ---------- piezas ----------

function Avatar({ who, size = 'md' }: { who: PetType | 'auditor' | 'user'; size?: 'sm' | 'md' | 'lg' }) {
  const box = { sm: 'size-8', md: 'size-10', lg: 'size-14' }[size]
  if (who === 'user')
    return (
      <span role="img" className={cn(box, 'grid shrink-0 place-items-center rounded-full border border-border bg-tile')} aria-label="Tú">
        <UserRound className="size-1/2" aria-hidden />
      </span>
    )
  return <img src={PET_IMAGES[who]} alt="" className={cn(box, 'shrink-0 object-contain')} />
}

function Title({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold tracking-tight">{children}</h1>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
    </div>
  )
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
      {children}
      <ChevronRight className="size-4" aria-hidden />
    </Link>
  )
}

const RISK: Record<Risk, { tone: 'success' | 'pending' | 'danger'; label: string }> = {
  bajo: { tone: 'success', label: 'Riesgo bajo' },
  medio: { tone: 'pending', label: 'Riesgo medio' },
  alto: { tone: 'danger', label: 'Riesgo alto' },
}

/** Estado del agente en palabras, no un spinner mudo. */
function AgentSteps({ steps, done }: { steps: string[]; done: number }) {
  return (
    <ol aria-live="polite" className="flex flex-col gap-2">
      {steps.map((s, i) => (
        <li key={s} className={cn('flex items-center gap-2 text-sm', i > done && 'text-muted-foreground')}>
          {i < done ? (
            <Check className="size-4 text-success" aria-hidden />
          ) : i === done ? (
            <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          ) : (
            <span className="size-4" aria-hidden />
          )}
          {i < done ? s.replace(/ está (\w+)/, ' terminó de $1').replace('…', '') : s}
        </li>
      ))}
    </ol>
  )
}

function PausedNote({ text = 'Tus pets están en pausa. No harán propuestas nuevas hasta que toques Reanudar.' }) {
  const { setPaused } = usePaused()
  return (
    <Card className="flex flex-col gap-3 border-danger/50 sm:flex-row sm:items-center">
      <Pause className="size-5 shrink-0 text-danger" aria-hidden />
      <p className="flex-1 text-sm">{text}</p>
      <Button variant="secondary" className="h-11" onClick={() => setPaused(false)}>
        Reanudar
      </Button>
    </Card>
  )
}

// ---------- índice ----------

const SCREENS = [
  { href: '/inicio', name: 'Inicio', fixes: 'Inicio corto, Hoy puedes gastar, racha, la propuesta principal y Belo MCP · simulado' },
  { href: '/aprobar', name: 'Por aprobar', fixes: 'Tarjeta protagonista, el agente dice qué hace, Deshacer de 30 s y motivo al rechazar' },
  { href: '/aprobar/aprobado', name: 'Por aprobar · después de aprobar', fixes: 'Confirmación con Deshacer visible 30 s' },
  { href: '/pets', name: 'Pets', fixes: 'Cards que se entienden en 5 s, Permisos con registro, tarjeta virtual y "Así entendí tu regla"' },
  { href: '/pupi', name: 'Pulpi', fixes: 'Chat y llamada en una hoja, sin el "Esto te propongo:" vacío' },
  { href: '/actividad', name: 'Actividad · Recibos', fixes: 'Recibo explicado, incluso lo que un pet decidió no hacer' },
  { href: '/actividad/mes', name: 'Actividad · Mi mes', fixes: 'Reporte con el debate como chat, mismas cifras que los recibos' },
  { href: '/tu', name: 'Tú', fixes: 'Racha, misiones y logros sin montos; lo que Pulpi sabe; los 3 candados' },
  { href: '/bienvenida', name: 'Bienvenida (3 pantallas)', fixes: 'Onboarding con los 3 candados' },
  { href: '/estados', name: 'Estados', fixes: 'Vacío, cargando y error con siguiente paso; la app en pausa' },
]

export function IndexScreen() {
  return (
    <>
      <Title sub="Propuesta navegable con datos de ejemplo. Prueba Pausar todos arriba: cambia todas las pantallas.">
        Borrador de UX
      </Title>
      <Card padding="lg">
        <h2 className="text-sm font-bold">Navegación: 5 destinos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Inicio · Pets · Pulpi (centro) · Actividad · Tú. Arriba siempre: saldo, avisos, Pausar todos y Datos simulados.
        </p>
      </Card>
      <ul className="mt-5 flex flex-col gap-2">
        {SCREENS.map((s) => (
          <li key={s.href}>
            <Link href={B + s.href} className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:bg-muted">
              <span className="flex-1">
                <span className="block font-semibold">{s.name}</span>
                <span className="block text-sm text-muted-foreground">{s.fixes}</span>
              </span>
              <ChevronRight className="size-5 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

// ---------- inicio ----------

export function InicioScreen() {
  const { paused } = usePaused()
  const [hidden, setHidden] = useState(false)
  const money = (n: number) => (hidden ? '••••' : formatUSD(n))
  const top = PROPOSALS[0]

  return (
    <>
      <section aria-label="Saldo">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">Hola, {USER.name}. Tienes</p>
          <Button variant="ghost" className="size-11 p-0" aria-label={hidden ? 'Mostrar saldo' : 'Ocultar saldo'} onClick={() => setHidden(!hidden)}>
            {hidden ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
          </Button>
        </div>
        <p className="text-4xl font-bold tracking-tight tabular-nums">{money(BALANCE.total)}</p>
        <div className="mt-1"><McpBadge /></div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BALANCE.boxes.map((b) => (
            <li key={b.id}>
              <Card variant="tile" padding="sm">
                <p className="text-xs text-muted-foreground">{b.label}</p>
                <p className="font-bold tabular-nums">{money(b.amount)}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <Card className="mt-4" accent="var(--color-success)">
        <p className="text-sm text-muted-foreground">Hoy puedes gastar</p>
        <p className="text-2xl font-bold tabular-nums">{money(BALANCE.hoyPuedesGastar)}</p>
        <p className="mt-1 text-sm text-muted-foreground">{BALANCE.hoyNota}</p>
      </Card>

      <Section title="Por aprobar" action={<MoreLink href={`${B}/aprobar`}>{`+${PROPOSALS.length - 1} más`}</MoreLink>}>
        {paused ? (
          <PausedNote text="En pausa: las propuestas quedan congeladas y no llegan nuevas." />
        ) : (
          <Link href={`${B}/aprobar`} className="block rounded-2xl border border-border bg-card p-4 hover:bg-muted" style={{ borderLeft: `4px solid ${PET_COLORS[top.pet]}` }}>
            <div className="flex items-center gap-3">
              <Avatar who={top.pet} />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">{ACTOR_NAMES[top.pet]} propone · vence en {top.expiresIn}</p>
                <p className="font-semibold">{top.title}</p>
              </div>
              <ArrowRight className="size-5" aria-hidden />
            </div>
          </Link>
        )}
      </Section>

      <Section title="Tu racha">
        <Card className="flex items-center gap-3">
          <Flame className="size-6 text-warning" aria-hidden />
          <p className="flex-1 text-sm">
            <span className="font-bold">{STREAK.quincenas} quincenas</span> decidiendo a tiempo
          </p>
          <Chip icon={<Award aria-hidden />}>{STREAK.badge}</Chip>
        </Card>
      </Section>

      <Section title="Tus pets" action={<MoreLink href={`${B}/pets`}>Ver pets</MoreLink>}>
        <ul className="grid grid-cols-4 gap-2">
          {PETS.map((p) => (
            <li key={p.type} className="flex flex-col items-center gap-1 text-center">
              <Avatar who={p.type} size="lg" />
              <span className="text-sm font-semibold">{p.name}</span>
              <span className="text-xs text-muted-foreground">{paused ? 'En pausa' : p.enabled ? 'Atento' : 'Apagado'}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Lo que viene">
        <Card padding="none" as="ul" className="divide-y divide-border">
          {UPCOMING.map((u) => (
            <li key={u.name} className="flex items-center gap-3 p-4">
              <Clock className="size-4 text-muted-foreground" aria-hidden />
              <span className="flex-1 text-sm font-semibold">{u.name}</span>
              <span className="text-sm text-muted-foreground">{u.when}</span>
              <span className="w-24 text-right text-sm font-semibold tabular-nums">{u.amount}</span>
            </li>
          ))}
        </Card>
      </Section>

      <Section title="Últimos movimientos" action={<MoreLink href={`${B}/actividad`}>Ver todo</MoreLink>}>
        <ul className="flex flex-col gap-2">
          {RECEIPTS.filter((r) => r.amount !== undefined).slice(0, 3).map((r) => (
            <ReceiptRow key={r.id} r={r} compact />
          ))}
        </ul>
      </Section>
    </>
  )
}

// ---------- aprobar ----------

const REASONS = ['No es buen momento', 'El monto no me convence', 'No quiero esta regla', 'Otro motivo']

type Phase = 'pensando' | 'lista' | 'aprobada' | 'rechazando' | 'rechazada'

export function AprobarScreen({ initial }: { initial?: 'aprobado' }) {
  const { paused } = usePaused()
  const [sel, setSel] = useState(PROPOSALS[0].id)
  const p = PROPOSALS.find((x) => x.id === sel)!
  const [phase, setPhase] = useState<Phase>(initial === 'aprobado' ? 'aprobada' : 'pensando')
  const [step, setStep] = useState(initial === 'aprobado' ? 2 : 0)
  const [left, setLeft] = useState(30)
  const [reason, setReason] = useState<string | null>(null)

  // Los pasos del agente se muestran con palabras antes de la tarjeta.
  useEffect(() => {
    if (phase !== 'pensando') return
    if (step >= p.steps.length) {
      setPhase('lista')
      return
    }
    const t = setTimeout(() => setStep(step + 1), 900)
    return () => clearTimeout(t)
  }, [phase, step, p.steps.length])

  // Ventana de 30 s para deshacer.
  useEffect(() => {
    if (phase !== 'aprobada' || left <= 0) return
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, left])

  const pick = (id: string) => {
    setSel(id)
    setPhase('pensando')
    setStep(0)
    setLeft(30)
    setReason(null)
  }

  return (
    <>
      <Title sub="Nada se mueve hasta que tú toques Aprobar. La voz nunca aprueba.">Por aprobar</Title>

      <div role="tablist" aria-label="Propuestas" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {PROPOSALS.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={x.id === sel}
            onClick={() => pick(x.id)}
            className={cn(
              'flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-semibold',
              x.id === sel ? 'border-foreground bg-tile' : 'border-border text-muted-foreground',
            )}
          >
            <Avatar who={x.pet} size="sm" />
            {ACTOR_NAMES[x.pet]}
          </button>
        ))}
      </div>

      {paused ? (
        <PausedNote text="En pausa: esta propuesta queda congelada. Reanuda para decidirla." />
      ) : phase === 'pensando' ? (
        <Card padding="lg">
          <AgentSteps steps={p.steps} done={step} />
        </Card>
      ) : phase === 'aprobada' ? (
        <Approved p={p} left={left} onUndo={() => pick(p.id)} />
      ) : phase === 'rechazada' ? (
        <Card padding="lg" className="flex flex-col gap-2">
          <p className="flex items-center gap-2 font-semibold"><Ban className="size-5" aria-hidden />Rechazada. No se movió nada.</p>
          <p className="text-sm text-muted-foreground">
            {ACTOR_NAMES[p.pet]} tendrá en cuenta tu motivo{reason ? `: "${reason}"` : ''}. Queda en tus Recibos.
          </p>
        </Card>
      ) : (
        <ProposalCard
          p={p}
          rejecting={phase === 'rechazando'}
          reason={reason}
          setReason={setReason}
          onApprove={() => setPhase('aprobada')}
          onReject={() => (phase === 'rechazando' ? setPhase('rechazada') : setPhase('rechazando'))}
          onCancelReject={() => setPhase('lista')}
        />
      )}
    </>
  )
}

function ProposalCard(props: {
  p: DraftProposal
  rejecting: boolean
  reason: string | null
  setReason: (r: string) => void
  onApprove: () => void
  onReject: () => void
  onCancelReject: () => void
}) {
  const { p } = props
  return (
    <Card as="article" padding="lg" accent={PET_COLORS[p.pet]} aria-labelledby="propuesta">
      <div className="flex flex-wrap items-center gap-2">
        <Avatar who={p.pet} />
        <p className="mr-auto text-sm font-semibold">{ACTOR_NAMES[p.pet]} propone</p>
        <Chip tone="auditor" icon={<ShieldCheck aria-hidden />}>Revisado por Auditor</Chip>
      </div>

      <h2 id="propuesta" className="mt-3 text-xl font-bold">{p.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Por tu regla: <span className="text-foreground">“{p.rule}”</span>
      </p>

      <p className="mt-4 text-4xl font-bold tabular-nums">{formatUSD(p.amount)}</p>

      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Card variant="tile" padding="sm">
          <p className="text-xs text-muted-foreground">Libre ahora</p>
          <p className="text-lg font-bold tabular-nums">{formatUSD(p.before)}</p>
        </Card>
        <ArrowRight className="size-5 text-muted-foreground" aria-hidden />
        <Card variant="tile" padding="sm">
          <p className="text-xs text-muted-foreground">Libre después</p>
          <p className="text-lg font-bold tabular-nums">{formatUSD(p.after)}</p>
        </Card>
      </div>

      {p.route && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Ruta de conversión</p>
          <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {[p.route.from, p.route.via, p.route.to].map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                {i > 0 && <ArrowRight className="size-4 text-muted-foreground" aria-hidden />}
                <span className="rounded-full bg-tile px-3 py-1">{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">{p.route.rate}</p>
        </div>
      )}

      <ul className="mt-4 flex flex-col gap-2 text-sm">
        <li className="flex flex-wrap items-center gap-2">
          <Chip tone={RISK[p.risk].tone}>{RISK[p.risk].label}</Chip>
          <span className="text-muted-foreground">{p.riskWhy}</span>
        </li>
        <li className="flex items-center gap-2 text-muted-foreground">
          <Clock className="size-4" aria-hidden />
          Vence en {p.expiresIn}. Si no decides, no pasa nada.
        </li>
      </ul>

      {props.rejecting ? (
        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-semibold">¿Por qué la rechazas? Así {ACTOR_NAMES[p.pet]} aprende.</legend>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button
                key={r}
                aria-pressed={props.reason === r}
                onClick={() => props.setReason(r)}
                className={cn(
                  'min-h-11 rounded-full border px-4 text-sm font-semibold',
                  props.reason === r ? 'border-foreground bg-tile' : 'border-border text-muted-foreground',
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-12" onClick={props.onCancelReject}>Volver</Button>
            <Button variant="danger-outline" className="h-12" onClick={props.onReject}>Rechazar</Button>
          </div>
        </fieldset>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12 text-base" onClick={props.onReject}>Rechazar</Button>
          <Button variant="success" className="h-12 text-base" onClick={props.onApprove}>
            <Check className="size-5" aria-hidden />
            Aprobar
          </Button>
        </div>
      )}
    </Card>
  )
}

function Approved({ p, left, onUndo }: { p: DraftProposal; left: number; onUndo: () => void }) {
  const open = left > 0
  return (
    <Card padding="lg" accent="var(--color-success)" role="status">
      <p className="flex items-center gap-2 text-lg font-bold">
        <Check className="size-5 text-success" aria-hidden />
        Listo: {p.title.charAt(0).toLowerCase() + p.title.slice(1)}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Tu libre ahora es {formatUSD(p.after)}. Queda en tus Recibos con el porqué.
      </p>
      {open ? (
        <>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-tile" aria-hidden>
            <div className="h-full bg-success transition-[width] motion-reduce:transition-none" style={{ width: `${(left / 30) * 100}%` }} />
          </div>
          <Button variant="secondary" className="mt-4 h-12 w-full text-base" onClick={onUndo}>
            <Undo2 className="size-5" aria-hidden />
            Deshacer ({left} s)
          </Button>
        </>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Ya pasaron los 30 s para deshacer. <Link href={`${B}/actividad`} className="font-semibold text-foreground underline">Ver recibo</Link>
        </p>
      )}
    </Card>
  )
}

// ---------- pets ----------

export function PetsScreen() {
  const { paused } = usePaused()
  const [on, setOn] = useState(() => Object.fromEntries(PETS.map((p) => [p.type, p.enabled])))
  const [open, setOpen] = useState<string | null>('spike')

  return (
    <>
      <Title sub="Qué hace cada pet, qué no hace nunca, su tope y sus permisos.">Tus pets</Title>
      {paused && <div className="mb-4"><PausedNote /></div>}
      <ul className="flex flex-col gap-3">
        {PETS.map((p) => {
          const moves = p.cap !== undefined
          return (
            <li key={p.type}>
              <Card as="article" padding="lg" accent={PET_COLORS[p.type]}>
                <div className="flex items-center gap-3">
                  <Avatar who={p.type} size="lg" />
                  <div className="flex-1">
                    <h2 className="text-lg font-bold">{p.name}</h2>
                    <p className="text-sm text-muted-foreground">{p.role}</p>
                  </div>
                  <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                    {paused ? 'En pausa' : on[p.type] ? 'Activo' : 'Apagado'}
                    <Switch checked={on[p.type]} disabled={paused} onCheckedChange={(v) => setOn({ ...on, [p.type]: v })} aria-label={`Activar ${p.name}`} />
                  </label>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Hace</p>
                    <ul className="mt-1 flex flex-col gap-1 text-sm">
                      {p.does.map((d) => (
                        <li key={d} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{d}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">No hace nunca</p>
                    <ul className="mt-1 flex flex-col gap-1 text-sm">
                      {p.doesNot.map((d) => (
                        <li key={d} className="flex gap-2"><Ban className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {moves ? (
                    <>
                      <Chip>Tope {formatUSD(p.cap!)} por movimiento</Chip>
                      <Chip>Modo {p.mode}</Chip>
                    </>
                  ) : (
                    <Chip icon={<Eye aria-hidden />}>Solo lee</Chip>
                  )}
                  <Chip icon={<Lock aria-hidden />}>Siempre pide tu aprobación</Chip>
                </div>

                <Button
                  variant="secondary"
                  className="mt-4 h-11 w-full"
                  aria-expanded={open === p.type}
                  onClick={() => setOpen(open === p.type ? null : p.type)}
                >
                  {open === p.type ? 'Ocultar permisos' : 'Ver permisos y regla'}
                </Button>

                {open === p.type && <PetDetail type={p.type} />}
              </Card>
            </li>
          )
        })}
        <li>
          <Card variant="dashed" padding="lg" className="flex items-center gap-3">
            <Plus className="size-5" aria-hidden />
            <p className="flex-1 text-sm font-semibold">Crear un pet con tu propia regla</p>
          </Card>
        </li>
      </ul>
    </>
  )
}

function PetDetail({ type }: { type: PetType }) {
  const pet = PETS.find((p) => p.type === type)!
  const [tools, setTools] = useState(pet.tools)
  const rule = PROPOSALS.find((x) => x.pet === type)?.rule
  return (
    <div className="mt-5 flex flex-col gap-5 border-t border-border pt-5">
      {rule && (
        <section>
          <h3 className="text-sm font-bold">Así entendí tu regla</h3>
          <Card variant="tile" className="mt-2 text-sm">
            <p className="text-muted-foreground">Escribiste: “{rule}”.</p>
            <p className="mt-2">
              Entendí: cuando pase eso, {pet.name} te <strong>propone</strong> un movimiento de hasta{' '}
              {formatUSD(pet.cap ?? 0)}. Nunca lo hace sin tu sí.
            </p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" className="h-11"><Check className="size-4" aria-hidden />Sí, así</Button>
              <Button variant="ghost" className="h-11"><PenLine className="size-4" aria-hidden />Corregir</Button>
            </div>
          </Card>
        </section>
      )}

      <section>
        <h3 className="text-sm font-bold">Permisos</h3>
        <ul className="mt-2 flex flex-col divide-y divide-border rounded-2xl bg-tile">
          {tools.map((t, i) => (
            <li key={t.name} className="flex min-h-12 items-center gap-3 px-4">
              <span className="flex-1 text-sm">{t.name}</span>
              <Switch
                checked={t.on}
                onCheckedChange={(v) => setTools(tools.map((x, j) => (j === i ? { ...x, on: v } : x)))}
                aria-label={t.name}
              />
            </li>
          ))}
          <li className="flex min-h-12 items-center gap-3 px-4">
            <span className="flex-1 text-sm">Pedir mi aprobación siempre</span>
            <Chip size="sm" icon={<Lock aria-hidden />}>Fijo</Chip>
          </li>
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">Además, ningún pet pasa de $500 por movimiento ni $1,000 al día.</p>
      </section>

      {pet.card && (
        <section>
          <h3 className="text-sm font-bold">Tarjeta virtual de {pet.name}</h3>
          <div className="mt-2 rounded-2xl border border-border bg-elevated p-4" style={{ borderTop: `4px solid ${PET_COLORS[type]}` }}>
            <div className="flex items-center justify-between">
              <CreditCard className="size-6" aria-hidden />
              <Chip size="sm">Simulada</Chip>
            </div>
            <p className="mt-4 font-mono text-lg tracking-widest">•••• •••• •••• {pet.card.last4}</p>
            <p className="mt-3 text-sm">
              Usado {formatUSD(pet.card.used)} de {formatUSD(pet.card.limit)} este mes
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-tile" aria-hidden>
              <div className="h-full bg-spike" style={{ width: `${(pet.card.used / pet.card.limit) * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Solo paga tus suscripciones. Si un cobro pasa el límite, se rechaza y te avisamos.</p>
            <Button variant="outline" className="mt-3 h-11"><Snowflake className="size-4" aria-hidden />Congelar tarjeta</Button>
          </div>
        </section>
      )}

      <section>
        <h3 className="text-sm font-bold">Registro de permisos</h3>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {pet.log.map((l) => (
            <li key={l.text} className="flex gap-3">
              <span className="w-14 shrink-0 text-muted-foreground">{l.when}</span>
              {l.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

// ---------- pupi ----------

export function PupiScreen() {
  const { paused } = usePaused()
  return (
    <>
      <Title sub="Chat y llamada en el mismo lugar. Pulpi responde con tus datos; nunca mueve plata.">Pulpi</Title>
      <div className="flex flex-col gap-3">
        <p className="max-w-[85%] rounded-2xl rounded-tl-sm bg-violet p-4 text-white">
          {paused
            ? `Tus pets están en pausa, ${USER.name}. Puedo contarte cómo vas, pero nadie propondrá nada hasta que reanudes.`
            : `Hola, ${USER.name}. Tienes ${PROPOSALS.length} propuestas por aprobar y hoy puedes gastar ${formatUSD(BALANCE.hoyPuedesGastar)}. ¿Te cuento cuál es la más urgente?`}
        </p>
        <div className="flex flex-wrap gap-2">
          {['¿Cuánto tengo libre?', '¿Me alcanza para la luz?', '¿Qué tengo por aprobar?'].map((q) => (
            <span key={q} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm">{q}</span>
          ))}
        </div>
      </div>
      <div className="mt-6 flex gap-2">
        <input
          aria-label="Escribir a Pulpi"
          placeholder="Escríbele a Pulpi…"
          className="h-12 flex-1 rounded-full border border-border bg-card px-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button className="h-12 px-5"><Phone className="size-5" aria-hidden />Llamar</Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">En la llamada, decir “apruébalo” solo te deja la propuesta en pantalla.</p>
    </>
  )
}

// ---------- actividad ----------

const KIND: Record<Receipt['kind'], { label: string; tone: 'success' | 'neutral' | 'danger' | 'pending' }> = {
  hecho: { label: 'Hecho', tone: 'success' },
  'no-hecho': { label: 'Decidió no hacer', tone: 'neutral' },
  rechazado: { label: 'Rechazado', tone: 'danger' },
  deshecho: { label: 'Deshecho', tone: 'pending' },
}

function ReceiptRow({ r, compact }: { r: Receipt; compact?: boolean }) {
  const skipped = r.kind === 'no-hecho'
  return (
    <li>
      <Card variant={skipped ? 'dashed' : 'default'} className="flex gap-3">
        <Avatar who={r.pet} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold">{r.title}</p>
            {r.amount !== undefined && (
              <p className={cn('shrink-0 font-bold tabular-nums', r.amount > 0 && 'text-success')}>
                {r.amount > 0 ? '+' : '−'}{formatUSD(Math.abs(r.amount))}
              </p>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{r.pet === 'user' ? 'Tú' : ACTOR_NAMES[r.pet]} · {r.when}</p>
          {!compact && (
            <>
              <div className="mt-2"><Chip size="sm" tone={KIND[r.kind].tone}>{KIND[r.kind].label}</Chip></div>
              <p className="mt-2 text-sm"><span className="font-semibold">Por qué: </span>{r.why}</p>
              {r.auditor && (
                <p className="mt-1 flex items-center gap-1 text-xs text-auditor-text"><ShieldCheck className="size-3.5" aria-hidden />{r.auditor}</p>
              )}
            </>
          )}
        </div>
      </Card>
    </li>
  )
}

export function ActividadScreen({ tab }: { tab: 'recibos' | 'mes' }) {
  const [filter, setFilter] = useState<Receipt['kind'] | 'todo'>('todo')
  const list = RECEIPTS.filter((r) => filter === 'todo' || r.kind === filter)
  return (
    <>
      <Title>Actividad</Title>
      <div role="tablist" className="mb-5 grid grid-cols-2 rounded-full bg-tile p-1">
        {(['recibos', 'mes'] as const).map((t) => (
          <Link
            key={t}
            role="tab"
            aria-selected={tab === t}
            href={t === 'recibos' ? `${B}/actividad` : `${B}/actividad/mes`}
            className={cn('flex min-h-11 items-center justify-center rounded-full text-sm font-semibold', tab === t ? 'bg-background' : 'text-muted-foreground')}
          >
            {t === 'recibos' ? 'Recibos' : 'Mi mes'}
          </Link>
        ))}
      </div>

      {tab === 'recibos' ? (
        <>
          <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
            {(['todo', 'hecho', 'no-hecho', 'rechazado'] as const).map((k) => (
              <button
                key={k}
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={cn(
                  'min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold',
                  filter === k ? 'border-foreground bg-tile' : 'border-border text-muted-foreground',
                )}
              >
                {k === 'todo' ? 'Todo' : KIND[k].label}
              </button>
            ))}
          </div>
          <ul className="flex flex-col gap-3">{list.map((r) => <ReceiptRow key={r.id} r={r} />)}</ul>
        </>
      ) : (
        <MiMes />
      )}
    </>
  )
}

function MiMes() {
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Gastaste', formatUSD(MONTH.gastado)],
          ['Para impuestos', formatUSD(MONTH.impuestos)],
          ['Rindiendo', formatUSD(MONTH.rindiendo)],
          ['Decisiones tuyas', String(MONTH.decisiones)],
        ].map(([k, v]) => (
          <li key={k}>
            <Card variant="tile" padding="sm">
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="text-lg font-bold tabular-nums">{v}</p>
            </Card>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Mismas cifras que tus Recibos. Impuestos y rendimiento son estimaciones.</p>

      <Section title="Lo más importante: vas al día con tus impuestos">
        <ol className="flex flex-col gap-3">
          {DEBATE.map((d) => (
            <li key={d.who} className="flex items-end gap-2">
              <Avatar who={d.who} size="sm" />
              <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-card p-3" style={{ borderLeft: `3px solid ${PET_COLORS[d.who]}` }}>
                <p className="text-xs font-semibold" style={{ color: PET_COLORS[d.who] }}>{ACTOR_NAMES[d.who]}</p>
                <p className="text-sm">{d.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Link href={`${B}/pupi`} className={cn(buttonVariants({ variant: 'secondary' }), 'mt-5 h-12 w-full')}>
        Hablar de esto con Pulpi
      </Link>
    </>
  )
}

// ---------- tú ----------

export function TuScreen() {
  return (
    <>
      <Title sub="Tu progreso cuenta hábitos, nunca montos.">Tú</Title>
      <Card padding="lg">
        <div className="flex items-center gap-3">
          <Flame className="size-8 text-warning" aria-hidden />
          <div className="flex-1">
            <p className="text-lg font-bold">{STREAK.quincenas} quincenas seguidas</p>
            <p className="text-sm text-muted-foreground">decidiendo a tiempo lo que proponen tus pets</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="font-semibold">Nivel {STREAK.level}</span>
          <span className="text-muted-foreground tabular-nums">{STREAK.xp} / {STREAK.xpNext} XP</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-tile" aria-hidden>
          <div className="h-full bg-violet" style={{ width: `${(STREAK.xp / STREAK.xpNext) * 100}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Si pierdes la racha no pasa nada: empieza otra vez la próxima quincena.</p>
      </Card>

      <Section title="Misiones de hoy">
        <Card padding="none" as="ul" className="divide-y divide-border">
          {[
            ['Decide una propuesta', true],
            ['Revisa tu Mi mes', false],
            ['Mira lo que Pulpi sabe de ti', false],
          ].map(([m, done]) => (
            <li key={String(m)} className="flex min-h-12 items-center gap-3 px-4">
              <span className={cn('grid size-6 place-items-center rounded-full border', done ? 'border-success bg-success text-black' : 'border-border')}>
                {done ? <Check className="size-4" aria-hidden /> : null}
              </span>
              <span className={cn('flex-1 text-sm', done && 'text-muted-foreground line-through')}>{m}</span>
              <span className="text-xs text-muted-foreground">+10 XP</span>
            </li>
          ))}
        </Card>
      </Section>

      <Section title="Logros">
        <ul className="flex flex-wrap gap-2">
          {[STREAK.badge, 'Primera regla', 'Revisé mis permisos'].map((b) => (
            <li key={b}><Chip icon={<Award aria-hidden />}>{b}</Chip></li>
          ))}
        </ul>
      </Section>

      <Section title="Lo que Pulpi sabe de ti">
        <Card padding="none" as="ul" className="divide-y divide-border">
          {['Cobras como freelance, en dólares', 'Pagas la luz en pesos', 'Prefieres esperar si la tasa está mala'].map((m) => (
            <li key={m} className="flex min-h-12 items-center gap-3 px-4">
              <span className="flex-1 text-sm">{m}</span>
              <Button variant="ghost" className="h-11">Borrar</Button>
            </li>
          ))}
        </Card>
      </Section>

      <Section title="Configuración · los 3 candados">
        <LocksList />
      </Section>
    </>
  )
}

function LocksList() {
  return (
    <ul className="flex flex-col gap-2">
      {[
        ['Nada se mueve sin tu sí', 'Cada movimiento espera a que toques Aprobar. La voz nunca aprueba.'],
        ['Topes que nadie pasa', 'Máximo $500 por movimiento y $1,000 al día, para todos los pets.'],
        ['Frenas cuando quieras', 'Pausar todos está siempre arriba, y tienes 30 s para deshacer.'],
      ].map(([t, d]) => (
        <li key={t}>
          <Card className="flex gap-3">
            <Lock className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
            <div>
              <p className="font-semibold">{t}</p>
              <p className="text-sm text-muted-foreground">{d}</p>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  )
}

// ---------- bienvenida ----------

export function BienvenidaScreen({ step }: { step: 1 | 2 | 3 }) {
  const [chosen, setChosen] = useState<string[]>(['taxie', 'piggie'])
  const next = step < 3 ? `${B}/bienvenida/${step + 1}` : `${B}/inicio`
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-44px)] max-w-md flex-col px-5 py-8">
      <div className="flex items-center justify-between">
        <ol aria-label={`Paso ${step} de 3`} className="flex gap-1.5">
          {[1, 2, 3].map((i) => (
            <li key={i} className={cn('h-1.5 w-8 rounded-full', i <= step ? 'bg-foreground' : 'bg-tile')} />
          ))}
        </ol>
        <Link href={`${B}/inicio`} className="flex min-h-11 items-center text-sm font-semibold text-muted-foreground">Saltar</Link>
      </div>

      <div className="flex-1 py-8">
        {step === 1 && (
          <>
            <h1 className="text-3xl font-bold tracking-tight">Tus pets cuidan tu plata</h1>
            <p className="mt-2 text-muted-foreground">Cada uno tiene una sola tarea. Te proponen; tú decides.</p>
            <ul className="mt-6 flex flex-col gap-3">
              {PETS.map((p) => (
                <li key={p.type} className="flex items-center gap-3">
                  <Avatar who={p.type} size="lg" />
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-sm text-muted-foreground">{p.role}</p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        {step === 2 && (
          <>
            <h1 className="text-3xl font-bold tracking-tight">Tres candados que nunca se abren</h1>
            <p className="mt-2 mb-6 text-muted-foreground">Ni tú ni Pulpi pueden apagarlos.</p>
            <LocksList />
          </>
        )}
        {step === 3 && (
          <>
            <h1 className="text-3xl font-bold tracking-tight">Elige con quién empiezas</h1>
            <p className="mt-2 mb-6 text-muted-foreground">Puedes cambiarlo cuando quieras en Pets.</p>
            <ul className="flex flex-col gap-2">
              {PETS.map((p) => {
                const on = chosen.includes(p.type)
                return (
                  <li key={p.type}>
                    <button
                      aria-pressed={on}
                      onClick={() => setChosen(on ? chosen.filter((c) => c !== p.type) : [...chosen, p.type])}
                      className={cn('flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3 text-left', on ? 'border-foreground bg-tile' : 'border-border')}
                    >
                      <Avatar who={p.type} />
                      <span className="flex-1">
                        <span className="block font-semibold">{p.name}</span>
                        <span className="block text-sm text-muted-foreground">{p.role}</span>
                      </span>
                      <span className={cn('grid size-6 place-items-center rounded-full border', on ? 'border-success bg-success text-black' : 'border-border')}>
                        {on && <Check className="size-4" aria-hidden />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-3">
        {step > 1 ? (
          <Link href={`${B}/bienvenida/${step - 1}`} className={cn(buttonVariants({ variant: 'outline' }), 'h-12 px-5')}>Atrás</Link>
        ) : (
          <span />
        )}
        <Link href={next} className={cn(buttonVariants({ variant: 'success' }), 'h-12 text-base')}>
          {step < 3 ? 'Siguiente' : `Empezar con ${chosen.length} pets`}
        </Link>
      </div>
    </div>
  )
}

// ---------- estados ----------

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-tile motion-reduce:animate-none', className)} aria-hidden />
}

const STATES = [
  {
    screen: 'Inicio',
    empty: ['Aún no tienes movimientos', 'Cuando recibas tu primer pago, tus pets te propondrán qué hacer.', 'Simular un pago'],
    loading: 'Pulpi está leyendo tu saldo en Belo…',
    error: 'No pudimos leer tu saldo. Tu dinero está bien; es la conexión.',
  },
  {
    screen: 'Por aprobar',
    empty: ['Todo decidido', 'No tienes nada por aprobar. Te avisamos en la campana cuando haya algo.', 'Ver cómo vas'],
    loading: 'El Auditor está revisando la propuesta…',
    error: 'No pudimos traer las propuestas. No se movió nada.',
  },
  {
    screen: 'Pets',
    empty: ['Todavía no tienes pets', 'Empieza con uno: Taxie separa impuestos y es el más simple.', 'Elegir un pet'],
    loading: 'Cargando a tus pets…',
    error: 'No pudimos cargar tus pets. Sus reglas siguen guardadas.',
  },
  {
    screen: 'Actividad',
    empty: ['Sin recibos todavía', 'Aquí verás todo lo que aprobaste, rechazaste o un pet decidió no hacer.', 'Ir a Por aprobar'],
    loading: 'Juntando tus recibos…',
    error: 'No pudimos traer tu actividad. Intenta de nuevo en un momento.',
  },
  {
    screen: 'Pulpi',
    empty: ['Todo decidido. ¿Te cuento cómo vas?', 'Pregúntale por tu saldo, tus suscripciones o tus pesos.', 'Preguntar a Pulpi'],
    loading: 'Pulpi está revisando tus números…',
    error: 'Pulpi no pudo responder. Te dejo la respuesta corta con tus datos.',
  },
]

export function EstadosScreen() {
  return (
    <>
      <Title sub="Cada pantalla tiene vacío, cargando y error, siempre con un siguiente paso.">Estados</Title>
      <Section title="La app en pausa">
        <PausedNote text="Así se ve cada sección cuando tocas Pausar todos: banda roja arriba, propuestas congeladas y pets en pausa." />
      </Section>
      {STATES.map((s) => (
        <Section key={s.screen} title={s.screen}>
          <div className="grid gap-3 md:grid-cols-3">
            <Card className="flex flex-col gap-2">
              <Chip size="sm">Vacío</Chip>
              <Inbox className="size-6 text-muted-foreground" aria-hidden />
              <p className="font-semibold">{s.empty[0]}</p>
              <p className="text-sm text-muted-foreground">{s.empty[1]}</p>
              <Button variant="secondary" className="mt-auto h-11">{s.empty[2]}</Button>
            </Card>
            <Card className="flex flex-col gap-2" aria-busy>
              <Chip size="sm">Cargando</Chip>
              <p className="flex items-center gap-2 text-sm">
                <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
                {s.loading}
              </p>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-10 w-full" />
            </Card>
            <Card className="flex flex-col gap-2 border-danger/40">
              <Chip size="sm" tone="danger">Error</Chip>
              <TriangleAlert className="size-6 text-danger" aria-hidden />
              <p className="text-sm">{s.error}</p>
              <Button variant="secondary" className="mt-auto h-11"><RefreshCw className="size-4" aria-hidden />Reintentar</Button>
            </Card>
          </div>
        </Section>
      ))}
    </>
  )
}
