'use client'

import { useState } from 'react'
import { Calculator, ChevronDown, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, Chip, Field, IconTile, Stepper } from '@/components/common'
import { formatUSDShort } from '@/core/format'
import { useBoxes, useRules, useSettings } from '@/core/hooks/use-belopets'
import { PET_COLORS } from '@/core/pets'

/** Rendimiento anual de MEXt que usa Piggie (mismo 4.50% del comparador). */
const YIELD_RATE = 0.045

type Verdict = { tone: 'success' | 'danger'; text: string }

/** "¿Qué pasa si...?" — simula un gasto y muestra el impacto por pet, sin mover nada. */
export function Simulator() {
  const { data: boxes = [] } = useBoxes()
  const { data: settings } = useSettings()
  const { data: rules } = useRules()
  const [concept, setConcept] = useState('unos tenis')
  const [amount, setAmount] = useState(200)
  const [spend, setSpend] = useState<number | null>(null)
  const [open, setOpen] = useState(false)

  const free = boxes.find((b) => b.id === 'disponible')?.amount ?? 0
  // El backend aún no manda maxPerDay; cuando lo mande, se usa ese valor.
  const maxPerDay = (settings as unknown as { maxPerDay?: number } | undefined)?.maxPerDay ?? 1000
  const minFree = rules?.piggie?.minFree ?? 300

  const remaining = spend === null ? free : Math.round((free - spend) * 100) / 100
  const yearlyLost = spend === null ? 0 : Math.round(spend * YIELD_RATE * 100) / 100
  const label = concept.trim() || 'eso'

  const spikeVerdict = (): Verdict => {
    if (spend === null) return { tone: 'success', text: '' }
    if (spend > free) return { tone: 'danger', text: `No te alcanza: tienes ${formatUSDShort(free)} libres.` }
    if (spend > maxPerDay)
      return { tone: 'danger', text: `Supera tu tope por día de ${formatUSDShort(maxPerDay)}.` }
    if (remaining < minFree)
      return { tone: 'danger', text: `Te deja con menos de ${formatUSDShort(minFree)} libres.` }
    return { tone: 'success', text: 'Dentro de tu presupuesto.' }
  }

  const verdict = spikeVerdict()
  const VerdictIcon = verdict.tone === 'danger' ? TriangleAlert : CircleCheck

  return (
    <section aria-label="¿Qué pasa si...?" className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-tile px-4 py-3.5 text-left outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="truncate text-base font-semibold">¿Qué pasa si...?</span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open ? (
        <>
      <Card>
        <div className="flex flex-col gap-4">
          <Field label="¿En qué gastarías?">
            <Input
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="unos tenis"
              aria-label="Concepto del gasto"
              className="sm:w-56"
            />
          </Field>
          <Field label="¿Cuánto cuesta?">
            <Stepper
              value={amount}
              step={10}
              min={10}
              max={5000}
              onChange={setAmount}
              label="Monto del gasto"
              format={formatUSDShort}
            />
          </Field>
          <div>
            <Button onClick={() => setSpend(amount)}>
              <Calculator className="size-4" aria-hidden />
              Calcular
            </Button>
          </div>

          {spend !== null && (
            <div className="flex flex-col gap-3">
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Simulación: no se mueve nada. Es solo para que veas el impacto antes de gastar.
              </p>

              <Card variant="tile" accent={PET_COLORS.piggie}>
                <div className="flex items-start gap-3">
                  <IconTile icon="piggie" size="sm" />
                  <div className="min-w-0">
                    <p className="font-medium">Piggie</p>
                    {spend > free ? (
                      <p className="text-sm text-muted-foreground">
                        Gastar {formatUSDShort(spend)} en {label} no te alcanza: tienes {formatUSDShort(free)}{' '}
                        libres.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Tu disponible baja de {formatUSDShort(free)} a {formatUSDShort(remaining)} y dejas de
                        ganar ≈ {formatUSDShort(yearlyLost)} al año (4.50% MEXt sobre ese monto).
                      </p>
                    )}
                  </div>
                </div>
              </Card>

              <Card variant="tile" accent={PET_COLORS.spike}>
                <div className="flex items-start gap-3">
                  <IconTile icon="spike" size="sm" />
                  <div className="min-w-0">
                    <p className="font-medium">Spike</p>
                    <p className="text-sm text-muted-foreground">
                      <Chip tone={verdict.tone} icon={<VerdictIcon className="size-3.5" aria-hidden />}>
                        {verdict.text}
                      </Chip>
                    </p>
                  </div>
                </div>
              </Card>

              <Card variant="tile" accent={PET_COLORS.taxie}>
                <div className="flex items-start gap-3">
                  <IconTile icon="taxie" size="sm" />
                  <div className="min-w-0">
                    <p className="font-medium">Taxie</p>
                    <p className="text-sm text-muted-foreground">
                      Sin efecto: esto es un gasto, no un ingreso. Taxie solo separa impuestos cuando te pagan.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </Card>
        </>
      ) : null}
    </section>
  )
}
