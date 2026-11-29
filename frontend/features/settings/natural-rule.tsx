'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Card, Chip } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, useAction } from '@/core/hooks/use-belopets'
import type { ParsedRule } from '@/core/types'

/**
 * "Escribe tu regla": the server reads the sentence (LLM or keywords), Zod checks it and the code writes
 * the summary. Nothing is saved until the person taps Confirmar; then we show the rule on last month.
 */
export function NaturalRule() {
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState<ParsedRule | null>(null)
  const [simulation, setSimulation] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const run = useAction()

  const interpret = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSimulation(null)
    try {
      setParsed(await api.parseRule(text.trim()))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No pude leer tu regla.')
    } finally {
      setBusy(false)
    }
  }

  const confirm = () => {
    const update = parsed?.update
    if (!update) return
    run(async () => {
      try {
        await api.updateRules(update)
        setSimulation((await api.simulateRule(update.petType)).text)
        toast.success('Regla guardada. Aplica desde tu próximo pago.')
        setParsed(null)
        setText('')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'No se guardó la regla.')
      }
    })
  }

  const correct = () => {
    setParsed(null)
    input.current?.focus()
  }

  return (
    <Card as="section" id="regla" className="scroll-mt-24">
      <h2 className="font-semibold">Escribe tu regla</h2>
      <p className="mt-1 text-sm text-muted-foreground">Dila con tus palabras. Te mostramos cómo la entendimos antes de guardar nada.</p>
      <form onSubmit={interpret} className="mt-4 flex flex-col gap-2">
        <Input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Guarda el 15% de cada pago, pero nunca más de $200 al mes"
          aria-label="Escribe tu regla en lenguaje natural"
          maxLength={300}
        />
        <Button type="submit" disabled={text.trim().length < 3 || busy}>
          {busy ? 'Leyendo…' : 'Interpretar'}
        </Button>
      </form>

      {parsed ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl bg-tile p-3" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Así entendí tu regla</p>
            <Chip size="sm">{parsed.source === 'llm' ? 'Leída con IA · validada' : 'Leída por palabras clave'}</Chip>
          </div>
          {parsed.understood ? <p className="text-sm">{parsed.understood}</p> : null}
          {parsed.notes.map((n) => (
            <p key={n} className="text-sm text-muted-foreground">
              {n}
            </p>
          ))}
          <div className="flex gap-2">
            {parsed.update ? (
              <Button size="sm" onClick={confirm}>
                Confirmar
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" onClick={correct}>
              Corregir
            </Button>
          </div>
        </div>
      ) : null}

      {simulation ? (
        <p className="mt-4 rounded-xl border border-border p-3 text-sm" aria-live="polite">
          <span className="font-semibold">Simulación: </span>
          {simulation}
        </p>
      ) : null}
    </Card>
  )
}
