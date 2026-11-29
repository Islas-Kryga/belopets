'use client'

import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Card, Chip, EmptyState } from '@/components/common'
import { formatUSDShort } from '@/core/format'
import { useSubscriptions } from '@/core/hooks/use-belopets'

/**
 * Suscripciones que vigila Spike. Solo lectura: si hay un cobro duplicado,
 * Spike lo propone para aprobar en Inicio (flujo de propuestas).
 */
export function SubscriptionsList() {
  const { data: subscriptions = [] } = useSubscriptions()
  const [open, setOpen] = useState(false)

  return (
    <section id="suscripciones" aria-label="Suscripciones vigiladas" className="scroll-mt-24">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-tile px-4 py-3.5 text-left outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-base font-semibold">Suscripciones vigiladas</span>
          <span className="shrink-0 rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
            {subscriptions.length}
          </span>
        </span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open ? (
        <>
      {subscriptions.length === 0 ? (
        <EmptyState>Todavía no hay suscripciones vigiladas.</EmptyState>
      ) : (
        <Card as="ul" className="md:p-5">
          {subscriptions.map((s) => {
            const duplicate = s.chargesThisMonth > 1 && !s.duplicateFrozen
            const unused = s.daysSinceLastUse >= 60
            return (
              <li
                key={s.id}
                className="flex flex-col gap-2 border-b border-border py-4 first:pt-0 last:border-0 last:pb-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{s.name}</p>
                  <span className="shrink-0 font-bold tabular-nums">
                    {formatUSDShort(s.amount)}
                    <span className="text-sm font-medium text-muted-foreground"> /mes</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Chip tone="neutral">
                    {s.chargesThisMonth} {s.chargesThisMonth === 1 ? 'cobro' : 'cobros'} este mes
                  </Chip>
                  <Chip tone="neutral">
                    {s.daysSinceLastUse} {s.daysSinceLastUse === 1 ? 'día' : 'días'} sin uso
                  </Chip>
                  {duplicate ? <Chip tone="pending">Cobro duplicado</Chip> : null}
                  {s.duplicateFrozen ? <Chip tone="success">Duplicado congelado</Chip> : null}
                  {unused ? <Chip tone="neutral">Sin uso en 60 días</Chip> : null}
                </div>
                {duplicate ? (
                  <p className="text-sm text-muted-foreground">
                    Cobro duplicado: Spike te lo propone para aprobar en Inicio.
                  </p>
                ) : null}
              </li>
            )
          })}
        </Card>
      )}
        </>
      ) : null}
    </section>
  )
}
