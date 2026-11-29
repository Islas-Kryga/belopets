'use client'

import { ArrowLeftRight, ArrowRight, Check, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, Chip, IconTile, Overline, SectionHeader } from '@/components/common'
import { formatUSD, formatUSDShort } from '@/core/format'
import { useStatus } from '@/core/hooks/use-belopets'
import { PROACTIVE_CONVERSION } from '@/core/mock-data'
import { PET_COLORS } from '@/core/pets'
import { cn } from '@/lib/utils'

type Decision = 'pending' | 'approved' | 'rejected'

/**
 * Pupi te propone: convierte solo lo necesario para la semana, con tu
 * aprobación. Mismo lenguaje visual que las tarjetas de "Por aprobar".
 * No pasa por api.approve: el mock solo guarda una propuesta por pet, así
 * que la decisión vive en estado local (mock).
 */
export function ProactiveBudget() {
  const { data: status } = useStatus()
  const [decision, setDecision] = useState<Decision>('pending')

  const proposal = PROACTIVE_CONVERSION
  const localAmount = Math.round(proposal.amount * proposal.rate)
  const paused = Boolean(status?.paused)
  const disabled = paused || decision !== 'pending'

  const decide = (kind: 'approve' | 'reject') => {
    if (kind === 'approve') {
      setDecision('approved')
      toast.success(`Demo: así aprobarías convertir ${formatUSD(proposal.amount)}. No se convirtió nada.`)
    } else {
      setDecision('rejected')
      toast.success('Rechazado. No se movió nada.')
    }
  }

  return (
    <section aria-labelledby="propuesta-proactiva-title" className="scroll-mt-24">
      <SectionHeader id="propuesta-proactiva-title" title="Pupi te propone" />
      <article
        aria-labelledby="propuesta-proactiva-card-title"
        className="rounded-2xl border border-border border-l-4 bg-card p-5 md:p-6"
        style={{ borderLeftColor: PET_COLORS.belo }}
      >
        {decision === 'pending' ? (
          <div className={cn('flex flex-col gap-4 transition-opacity', paused && 'opacity-50')}>
            <header className="flex items-center gap-3">
              <IconTile icon="belo" size="sm" />
              <span className="font-semibold">Pupi</span>
              <Chip tone="pending" className="ml-auto">
                Pendiente
              </Chip>
            </header>

            <div className="flex flex-col gap-2.5">
              <h3 id="propuesta-proactiva-card-title" className="text-card-title text-balance">
                Convierte {formatUSDShort(proposal.amount)} para tu semana
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                {proposal.reason} Convierte {formatUSD(proposal.amount)}, es lo que vas a gastar esta semana.
                ¿Apruebas o no?
              </p>
              <Chip icon={<ArrowLeftRight aria-hidden />} className="font-medium whitespace-normal">
                {proposal.fxHint}
              </Chip>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <Card variant="tile" padding="sm">
                <Overline className="text-[11px]">Antes</Overline>
                <p className="mt-1 font-bold tabular-nums">{formatUSD(proposal.amount)}</p>
                <p className="text-xs text-muted-foreground">libres (USDC)</p>
              </Card>
              <ArrowRight className="size-5 text-tertiary" aria-label="pasa a" />
              <Card variant="tile" padding="sm">
                <Overline className="text-[11px]">Después</Overline>
                <p className="mt-1">
                  <span className="font-bold tabular-nums text-primary">
                    {localAmount.toLocaleString('es-MX')} {proposal.currency}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">para la semana</p>
              </Card>
            </div>

            <Chip tone="pending" icon={<ShieldCheck aria-hidden />}>
              Simulado: no pasa por el Auditor todavía
            </Chip>

            {paused ? (
              <p className="text-sm text-muted-foreground">Tus pets están en pausa.</p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                size="lg"
                className="h-12 font-semibold sm:flex-1"
                disabled={disabled}
                onClick={() => decide('approve')}
              >
                <Check aria-hidden />
                Aprobar
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-12 sm:flex-1"
                disabled={disabled}
                onClick={() => decide('reject')}
              >
                <X aria-hidden />
                Rechazar
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-4" role="status">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-black">
              <Check className="size-6" strokeWidth={3} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-xs font-medium text-muted-foreground">Pupi · Conversión proactiva</p>
              <h3 id="propuesta-proactiva-card-title" className="text-lg font-bold">
                {decision === 'approved' ? 'Hecho' : 'Rechazado'}
              </h3>
              <p className="text-sm text-muted-foreground text-pretty">
                {decision === 'approved'
                  ? `Pupi convertirá ${formatUSD(proposal.amount)} a ${proposal.currency} para tu semana.`
                  : 'Lo rechazaste, así que no se movió nada.'}
              </p>
            </div>
          </div>
        )}
      </article>
    </section>
  )
}
