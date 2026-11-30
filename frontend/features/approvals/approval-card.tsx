'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Check, CircleAlert, ListChecks, ShieldCheck, Undo2, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { UNDO_WINDOW_MS } from '@/core/config'
import { formatUSD } from '@/core/format'
import { ACTOR_NAMES, PET_COLORS } from '@/core/pets'
import type { Proposal, Snapshot } from '@/core/types'
import { cn } from '@/lib/utils'
import { Card, Chip, IconTile, Overline } from '@/components/common'

interface ApprovalCardProps {
  proposal: Proposal
  now: number
  paused: boolean
  petEnabled: boolean
  onApprove: () => Promise<unknown>
  onReject: () => Promise<unknown>
  onUndo: () => Promise<unknown>
  /** Compacta: solo título, montos y Aprobar/Rechazar; detalles al picar. Para el chat. */
  compact?: boolean
}

export function ApprovalCard(props: ApprovalCardProps) {
  const { proposal } = props
  const reduceMotion = useReducedMotion()

  return (
    <motion.article
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, transition: { duration: 0.3 } }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      aria-labelledby={`${proposal.id}-title`}
      className="rounded-2xl border border-border border-l-4 bg-card p-5 md:p-6"
      style={{ borderLeftColor: PET_COLORS[proposal.petType] }}
    >
      {proposal.status === 'approved' ? (
        <DoneState {...props} />
      ) : props.compact ? (
        <CompactPendingState {...props} />
      ) : (
        <PendingState {...props} />
      )}
    </motion.article>
  )
}

function CompactPendingState({ proposal, paused, petEnabled, onApprove, onReject }: ApprovalCardProps) {
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null)
  const [expanded, setExpanded] = useState(false)
  const name = ACTOR_NAMES[proposal.petType]
  const blocked = proposal.auditorBlocked
  const disabled = paused || !petEnabled || Boolean(busy)

  const handle = async (kind: 'approve' | 'reject', fn: () => Promise<unknown>) => {
    setBusy(kind)
    try {
      await fn()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className={cn('flex flex-col gap-3 transition-opacity', (paused || !petEnabled) && 'opacity-50')}>
      <header className="flex items-center gap-3">
        <IconTile icon={proposal.petType} size="sm" />
        <span className="font-semibold">{name}</span>
        <Chip tone="pending" className="ml-auto">
          Pendiente
        </Chip>
      </header>
      <h3 id={`${proposal.id}-title`} className="text-card-title text-balance">
        {proposal.title}
      </h3>
      <p className="text-sm text-muted-foreground">
        Antes:{' '}
        <span className="font-semibold text-foreground tabular-nums">
          {formatSnapshot(proposal.before)} {proposal.before.label}
        </span>{' '}
        →{' '}
        <span className="font-semibold text-primary tabular-nums">
          {proposal.after.map((s) => `${formatSnapshot(s)} ${s.label}`).join(' + ')}
        </span>
      </p>
      {expanded ? (
        <div className="flex flex-col gap-2.5">
          <Chip icon={<ListChecks aria-hidden />} className="font-medium whitespace-normal">
            <span className="text-muted-foreground">Regla:</span> {proposal.ruleTitle}
          </Chip>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{proposal.explanation}</p>
          <BalanceFlow before={proposal.before} after={proposal.after} />
          <Chip tone="auditor" icon={<ShieldCheck aria-hidden />}>
            Revisado por Auditor
          </Chip>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="self-start text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        {expanded ? 'Ocultar detalles' : 'Ver detalles'}
      </button>
      {blocked ? (
        <p role="alert" className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 p-3 text-sm">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-negative" aria-hidden />
          <span>
            <span className="font-semibold">El Auditor la detuvo:</span> {blocked}
          </span>
        </p>
      ) : null}
      {blocked ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          No se puede aprobar por hoy: {name} ya llegó a su tope. Recházala para limpiarla de tu lista; {name} te
          propondrá de nuevo cuando pueda.
        </p>
      ) : null}
      {!petEnabled && !paused ? (
        <p className="text-sm text-muted-foreground">{name} está apagado. Enciéndelo en Mis pets para poder aprobar.</p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          size="lg"
          className="h-12 font-semibold sm:flex-1"
          disabled={disabled || Boolean(blocked)}
          onClick={() => handle('approve', onApprove)}
        >
          <Check aria-hidden />
          {busy === 'approve' ? 'Aprobando…' : 'Aprobar'}
        </Button>
        <Button
          variant={blocked ? 'default' : 'outline'}
          size="lg"
          className="h-12 sm:flex-1"
          disabled={disabled}
          onClick={() => handle('reject', onReject)}
        >
          <X aria-hidden />
          Rechazar
        </Button>
      </div>
    </div>
  )
}

function PendingState({ proposal, paused, petEnabled, onApprove, onReject }: ApprovalCardProps) {
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null)
  const name = ACTOR_NAMES[proposal.petType]
  const blocked = proposal.auditorBlocked
  const disabled = paused || !petEnabled || Boolean(busy)

  const handle = async (kind: 'approve' | 'reject', fn: () => Promise<unknown>) => {
    setBusy(kind)
    try {
      await fn()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className={cn('flex flex-col gap-4 transition-opacity', (paused || !petEnabled) && 'opacity-50')}>
      <header className="flex items-center gap-3">
        <IconTile icon={proposal.petType} size="sm" />
        <span className="font-semibold">{name}</span>
        <Chip tone="pending" className="ml-auto">
          Pendiente
        </Chip>
      </header>

      <div className="flex flex-col gap-2.5">
        <h3 id={`${proposal.id}-title`} className="text-card-title text-balance">
          {proposal.title}
        </h3>
        <Chip icon={<ListChecks aria-hidden />} className="font-medium whitespace-normal">
          <span className="text-muted-foreground">Regla:</span> {proposal.ruleTitle}
        </Chip>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{proposal.explanation}</p>
      </div>

      <BalanceFlow before={proposal.before} after={proposal.after} />

      <Chip tone="auditor" icon={<ShieldCheck aria-hidden />}>
        Revisado por Auditor
      </Chip>

      {blocked ? (
        <p role="alert" className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 p-3 text-sm">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-negative" aria-hidden />
          <span>
            <span className="font-semibold">El Auditor la detuvo:</span> {blocked}
          </span>
        </p>
      ) : null}
      {blocked ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          No se puede aprobar por hoy: {name} ya llegó a su tope. Recházala para limpiarla de tu lista; {name} te
          propondrá de nuevo cuando pueda.
        </p>
      ) : null}
      {!petEnabled && !paused ? (
        <p className="text-sm text-muted-foreground">{name} está apagado. Enciéndelo en Mis pets para poder aprobar.</p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          size="lg"
          className="h-12 font-semibold sm:flex-1"
          disabled={disabled || Boolean(blocked)}
          onClick={() => handle('approve', onApprove)}
        >
          <Check aria-hidden />
          {busy === 'approve' ? 'Aprobando…' : 'Aprobar'}
        </Button>
        <Button
          variant={blocked ? 'default' : 'outline'}
          size="lg"
          className="h-12 sm:flex-1"
          disabled={disabled}
          onClick={() => handle('reject', onReject)}
        >
          <X aria-hidden />
          Rechazar
        </Button>
      </div>
    </div>
  )
}

function formatSnapshot(s: Snapshot) {
  if (s.unit === 'mxn') return `${s.value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`
  return s.unit === 'usd' ? formatUSD(s.value) : `${s.value}`
}

function BalanceFlow({ before, after }: { before: Snapshot; after: Snapshot[] }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      <Card variant="tile" padding="sm">
        <Overline className="text-[11px]">Antes</Overline>
        <p className="mt-1 font-bold tabular-nums">{formatSnapshot(before)}</p>
        <p className="text-xs text-muted-foreground">{before.label}</p>
      </Card>
      <ArrowRight className="size-5 text-tertiary" aria-label="pasa a" />
      <Card variant="tile" padding="sm">
        <Overline className="text-[11px]">Después</Overline>
        {after.map((s) => (
          <p key={s.label} className="mt-1">
            <span className="font-bold tabular-nums text-primary">{formatSnapshot(s)}</span>{' '}
            <span className="text-xs text-muted-foreground">{s.label}</span>
          </p>
        ))}
      </Card>
    </div>
  )
}

const CONFETTI = Array.from({ length: 10 }, (_, i) => ({
  x: Math.cos((i / 10) * Math.PI * 2) * 34,
  y: Math.sin((i / 10) * Math.PI * 2) * 34,
}))

function DoneState({ proposal, now, onUndo }: ApprovalCardProps) {
  const [busy, setBusy] = useState(false)
  const reduceMotion = useReducedMotion()
  const approvedAt = proposal.approvedAt ? new Date(proposal.approvedAt).getTime() : now
  const secondsLeft = Math.max(0, Math.ceil((UNDO_WINDOW_MS - (now - approvedAt)) / 1000))

  return (
    <div className="flex items-start gap-4" role="status">
      <span className="relative flex size-12 shrink-0 items-center justify-center">
        {!reduceMotion &&
          CONFETTI.map((c, i) => (
            <motion.span
              key={i}
              aria-hidden
              className="absolute size-1.5 rounded-full bg-primary"
              initial={{ x: 0, y: 0, opacity: 1 }}
              animate={{ x: c.x, y: c.y, opacity: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          ))}
        <motion.span
          initial={reduceMotion ? false : { scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 14 }}
          className="flex size-12 items-center justify-center rounded-full bg-primary text-black"
        >
          <Check className="size-6" strokeWidth={3} aria-hidden />
        </motion.span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-xs font-medium text-muted-foreground">
          {ACTOR_NAMES[proposal.petType]} · {proposal.doneTitle}
        </p>
        <h3 id={`${proposal.id}-title`} className="text-lg font-bold">
          Hecho
        </h3>
        <p className="text-sm text-muted-foreground text-pretty">{proposal.doneWhy}</p>
      </div>
      {secondsLeft > 0 ? (
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await onUndo()
            } finally {
              setBusy(false)
            }
          }}
          aria-label={`Deshacer, quedan ${secondsLeft} segundos`}
        >
          <Undo2 aria-hidden />
          Deshacer <span className="tabular-nums text-muted-foreground">{secondsLeft}s</span>
        </Button>
      ) : null}
    </div>
  )
}
