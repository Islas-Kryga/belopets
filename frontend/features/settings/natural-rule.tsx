'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, useAction } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import type { RuleUpdate } from '@/core/types'
import { Card } from '@/components/common'

type ParsedRule = { update: RuleUpdate; summary: string; done: string }

const ALLOWED_PERCENT = [10, 15, 20, 25] as const

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function toNumber(raw: string): number {
  let s = raw.replace(/[$\s]/g, '')
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '')
  else s = s.replace(',', '.')
  return Number(s)
}

/**
 * Interpreta una regla escrita en lenguaje natural y la convierte en una
 * actualización de reglas del backend. No llama a ningún endpoint: todo el
 * parseo es en cliente. Ejemplos:
 * "separa 15% para impuestos" -> Taxie percent 15
 * "si me pagan más de $1,000, guarda el 20%" -> Piggie maxToYield $200
 * "deja $300 libres" -> Piggie minFree 300
 * "avísame de cobros duplicados" -> Spike duplicates
 */
function parseRule(text: string): ParsedRule | null {
  const t = normalize(text)
  const percentMatch = t.match(/(\d+(?:[.,]\d+)?)\s*%/)
  const percent = percentMatch ? toNumber(percentMatch[1]) : null
  const amounts = [...t.matchAll(/\$\s*(\d[\d.,]*)/g)]
    .map((m) => toNumber(m[1]))
    .filter((n) => Number.isFinite(n) && n > 0)
  const amount = amounts[0] ?? null

  const isTaxie = t.includes('impuesto')
  const isSpike = t.includes('suscrip') || t.includes('cobro')
  const isPiggie = t.includes('ahorr') || t.includes('guard') || t.includes('rendir') || t.includes('rendimiento')

  if (isTaxie && percent !== null) {
    const p = ALLOWED_PERCENT.reduce((best, v) => (Math.abs(v - percent) < Math.abs(best - percent) ? v : best))
    return {
      update: { petType: 'taxie', rules: { percent: p } },
      summary: `Taxie separará ${p}% de cada pago para impuestos.`,
      done: `Listo. Taxie separará ${p}% de tus próximos pagos.`,
    }
  }

  if (isSpike) {
    if (t.includes('duplicad')) {
      return {
        update: { petType: 'spike', rules: { duplicates: true } },
        summary: 'Spike te avisará de cobros duplicados.',
        done: 'Listo. Spike te avisará de cobros duplicados.',
      }
    }
    if (t.includes('sin uso')) {
      return {
        update: { petType: 'spike', rules: { unused: true } },
        summary: 'Spike te avisará de suscripciones sin uso en 60 días.',
        done: 'Listo. Spike te avisará de suscripciones sin uso.',
      }
    }
    if (t.includes('raro')) {
      return {
        update: { petType: 'spike', rules: { unusual: true } },
        summary: 'Spike te avisará de gastos raros.',
        done: 'Listo. Spike te avisará de gastos raros.',
      }
    }
    return {
      update: { petType: 'spike', rules: { duplicates: true } },
      summary: 'Spike te avisará de cobros duplicados.',
      done: 'Listo. Spike te avisará de cobros duplicados.',
    }
  }

  if (isPiggie) {
    if (percent !== null) {
      const base = amount ?? 500
      const value = Math.max(50, Math.round(((percent / 100) * base) / 50) * 50)
      return {
        update: { petType: 'piggie', rules: { maxToYield: value } },
        summary: `Piggie moverá hasta ${formatUSDShort(value)} a rendimiento (${percent}% de ${formatUSDShort(base)}).`,
        done: `Listo. Piggie moverá hasta ${formatUSDShort(value)} a rendimiento.`,
      }
    }
    if (amount !== null) {
      if (t.includes('libre')) {
        return {
          update: { petType: 'piggie', rules: { minFree: amount } },
          summary: `Piggie siempre te dejará al menos ${formatUSDShort(amount)} libres.`,
          done: `Listo. Piggie siempre te dejará al menos ${formatUSDShort(amount)} libres.`,
        }
      }
      return {
        update: { petType: 'piggie', rules: { maxToYield: amount } },
        summary: `Piggie moverá hasta ${formatUSDShort(amount)} a rendimiento cuando te paguen.`,
        done: `Listo. Piggie moverá hasta ${formatUSDShort(amount)} a rendimiento.`,
      }
    }
  }

  return null
}

export function NaturalRule() {
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState<ParsedRule | null>(null)
  const [notUnderstood, setNotUnderstood] = useState(false)
  const run = useAction()

  const interpret = (e: React.FormEvent) => {
    e.preventDefault()
    const result = parseRule(text)
    if (result) {
      setParsed(result)
      setNotUnderstood(false)
    } else {
      setParsed(null)
      setNotUnderstood(true)
    }
  }

  const approve = () => {
    if (!parsed) return
    run(async () => {
      await api.updateRules(parsed.update)
      toast.success(parsed.done)
      setParsed(null)
      setText('')
    })
  }

  return (
    <Card as="section">
      <h2 className="font-semibold">Escribe tu regla</h2>
      <p className="mt-1 text-sm text-muted-foreground">Dila con tus palabras y el agente la convierte en regla.</p>
      <form onSubmit={interpret} className="mt-4 flex flex-col gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe tu regla..."
          aria-label="Escribe tu regla en lenguaje natural"
        />
        <Button type="submit" disabled={!text.trim()}>
          Interpretar
        </Button>
      </form>
      {parsed ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl bg-tile p-3">
          <p className="text-sm font-medium">Así la entendí</p>
          <p className="text-sm text-muted-foreground">{parsed.summary}</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={approve}>
              Aprobar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setParsed(null)}>
              Corregir
            </Button>
          </div>
        </div>
      ) : null}
      {notUnderstood ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No entendí la regla. Prueba así: “separa 15% para impuestos” o “guarda $100 al llegar un pago”.
        </p>
      ) : null}
    </Card>
  )
}
