'use client'

import Link from 'next/link'
import { ArrowLeftRight, Check, TrendingUp } from 'lucide-react'
import { Card, Chip, IconTile, SectionHeader } from '@/components/common'
import { buttonVariants } from '@/components/ui/button'
import { useFx, useProposals } from '@/core/hooks/use-belopets'
import { PET_COLORS } from '@/core/pets'

const mxn = (n: number) => `${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`

/**
 * Tus pesos: si no te alcanzan para los pagos fijos en moneda local, Spike
 * propone convertir solo lo que falta. Es una propuesta normal (Auditor,
 * topes, Aprobar); esta tarjeta solo la resume y lleva a ella. Con la tasa de
 * hoy contra el promedio de 7 días. Todo simulado.
 */
export function ProactiveBudget() {
  const { data: proposals = [] } = useProposals()
  const { data: fx } = useFx()
  const p = proposals.find((x) => x.rule === 'FX_BUDGET')
  const got = p?.effect.kind === 'convert' ? p.effect.amountLocal : null

  return (
    <section id="pesos" aria-labelledby="pesos-title" className="scroll-mt-24">
      <SectionHeader id="pesos-title" title="Tus pesos" />
      <Card padding="lg" accent={PET_COLORS.spike} className="flex flex-col gap-4 border-l-4">
        <header className="flex items-center gap-3">
          <IconTile icon="spike" size="sm" />
          <span className="font-semibold">Spike · pagos fijos en pesos</span>
          <Chip size="sm" className="ml-auto">
            Tasa simulada
          </Chip>
        </header>

        {p && p.status === 'pending' ? (
          <>
            <p className="text-sm leading-relaxed text-pretty">{p.explanation}</p>
            {got !== null ? (
              <p className="flex items-center gap-2 font-semibold tabular-nums">
                <ArrowLeftRight className="size-4 text-tertiary" aria-hidden />
                {p.amount} USDC → {mxn(got)}
              </p>
            ) : null}
            <Link href="/chat#por-aprobar" className={buttonVariants({ size: 'lg', className: 'h-12 w-full font-semibold sm:w-auto' })}>
              Ver propuesta
            </Link>
          </>
        ) : p && p.status === 'approved' ? (
          <p className="flex items-start gap-2 text-sm">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {p.doneWhy}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Tus pesos alcanzan para tus pagos fijos de esta semana. No hace falta convertir.</p>
        )}

        {fx ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-tile px-3 py-2 text-sm">
            <TrendingUp className="size-4 text-tertiary" aria-hidden />
            <span className="tabular-nums">
              Hoy 1 USD = {fx.current} MXN · promedio de 7 días {fx.average7d}
            </span>
            {fx.better ? (
              <Chip size="sm" tone="success">
                {fx.diffPercent}% mejor
              </Chip>
            ) : null}
          </div>
        ) : null}
      </Card>
    </section>
  )
}
