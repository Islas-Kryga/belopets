'use client'

import { Check, ChevronDown, ChevronRight, ListChecks, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Card, ChoiceChips, Chip, Overline } from '@/components/common'
import { Switch } from '@/components/ui/switch'
import { formatUSDShort } from '@/core/format'
import type { PetMode } from '@/core/types'
import { MODE_LABELS } from '@/features/pets/rule-summary'

const MODES = ['cauteloso', 'equilibrado', 'intenso'] as const

/**
 * The info block under every pet card (built-in or custom):
 * can / can't, limit, mode, active rule and on/off switch.
 */
export function PetDetails({
  can,
  cannot,
  limit,
  mode,
  rule,
  enabled,
  onToggle,
  onModeChange,
  configureHref,
  footerExtra,
  permissions,
}: {
  can: string[]
  cannot: string[]
  limit: number
  mode: PetMode
  rule: string | null
  enabled: boolean
  onToggle: () => void
  onModeChange: (mode: PetMode) => void
  configureHref?: string
  footerExtra?: React.ReactNode
  /** Permisos block (built-in pets). */
  permissions?: React.ReactNode
}) {
  const [showDetails, setShowDetails] = useState(false)

  return (
    <Card className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        aria-expanded={showDetails}
        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-tile px-3 py-2.5 text-left text-sm font-medium outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        {showDetails ? 'Ocultar detalles' : 'Ver detalles'}
        <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform ${showDetails ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {showDetails ? (
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <Overline className="mb-1.5">Qué puede hacer</Overline>
            <ul className="flex flex-col gap-1">
              {can.map((c) => (
                <li key={c} className="flex gap-1.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Overline className="mb-1.5">Qué no puede hacer</Overline>
            <ul className="flex flex-col gap-1">
              {cannot.map((c) => (
                <li key={c} className="flex gap-1.5 text-muted-foreground">
                  <X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <dl className="flex flex-col gap-3 border-t border-border pt-3 text-sm">
        {rule ? (
          <div className="flex flex-col gap-1.5">
            <dt>
              <Overline as="span">Regla activa</Overline>
            </dt>
            <dd>
              <Chip icon={<ListChecks aria-hidden />} className="font-medium whitespace-normal">
                {rule}
              </Chip>
            </dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <dt>
            <Overline as="span">Tope</Overline>
          </dt>
          <dd className={limit > 0 ? 'text-amount' : 'text-muted-foreground'}>
            {limit > 0 ? `${formatUSDShort(limit)} por movimiento` : 'No aplica · no mueve dinero'}
          </dd>
        </div>
        <div className="flex flex-col gap-1.5">
          <dt>
            <Overline as="span">Modo</Overline>
          </dt>
          <dd>
            <ChoiceChips label="Modo" options={MODES} value={mode} format={(m) => MODE_LABELS[m]} onChange={onModeChange} />
          </dd>
        </div>
      </dl>

      {permissions}

      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
        <label className="flex items-center gap-2.5 text-sm font-medium">
          <Switch checked={enabled} onCheckedChange={onToggle} />
          {enabled ? 'Encendido' : 'Apagado'}
        </label>
        <div className="flex items-center gap-3">
          {footerExtra}
          {configureHref ? (
            <Link href={configureHref} className="inline-flex items-center text-sm font-medium text-primary hover:underline">
              Configurar <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
    </Card>
  )
}
