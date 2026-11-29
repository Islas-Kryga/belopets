'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { formatUSD } from '@/core/format'
import { api, useAction, useBoxes } from '@/core/hooks/use-belopets'
import { USDC_TO_LOCAL } from '@/core/mock-data'

export type MoneyAction = 'deposit' | 'send' | 'convert'

const COPY: Record<MoneyAction, { title: string; description: string; cta: string }> = {
  deposit: {
    title: 'Ingresar dinero',
    description: 'Suma dinero a tu saldo libre. Tus pets te propondrán qué hacer con él, pero nada se mueve sin tu sí.',
    cta: 'Ingresar',
  },
  send: {
    title: 'Enviar dinero',
    description: 'Lo envías tú. Los pets nunca envían dinero a otras cuentas.',
    cta: 'Enviar',
  },
  convert: {
    title: `Convertir a ${USDC_TO_LOCAL.currency}`,
    description: 'Cambia USDC de tu saldo libre a tu moneda local.',
    cta: 'Convertir',
  },
}

const inputClass =
  'h-12 w-full rounded-xl border border-border bg-tile px-3 text-base outline-none placeholder:text-tertiary focus-visible:ring-3 focus-visible:ring-ring/60'

/** Amount dialog behind the Ingresar / Enviar / Convertir buttons of Cartera. */
export function MoneyDialog({ action, trigger }: { action: MoneyAction; trigger: React.ReactElement }) {
  const { data: boxes = [] } = useBoxes()
  const run = useAction()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [to, setTo] = useState('')
  const [saving, setSaving] = useState(false)

  const free = boxes.find((b) => b.id === 'disponible')?.amount ?? 0
  const value = Number(amount.replace(',', '.'))
  const copy = COPY[action]
  const needsFunds = action !== 'deposit'
  const tooMuch = needsFunds && value > free
  const canSave = value > 0 && !tooMuch && (action !== 'send' || to.trim().length > 0) && !saving

  const submit = () =>
    run(async () => {
      setSaving(true)
      try {
        if (action === 'deposit') await api.deposit(value)
        if (action === 'send') await api.send(to.trim(), value)
        if (action === 'convert') await api.convert(value)
        toast.success(
          action === 'deposit'
            ? `Ingresaste ${formatUSD(value)} USDC.`
            : action === 'send'
              ? `Enviaste ${formatUSD(value)} USDC a ${to.trim()}.`
              : `Convertiste ${formatUSD(value)} USDC a ${USDC_TO_LOCAL.currency}.`,
        )
        setOpen(false)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Algo salió mal.')
      } finally {
        setSaving(false)
      }
    })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setAmount('')
          setTo('')
        }
        setOpen(next)
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="rounded-3xl border border-border bg-card p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-section">{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (canSave) submit()
          }}
        >
          {action === 'send' ? (
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Para</span>
              <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="$belotag" maxLength={30} className={inputClass} />
            </label>
          ) : null}
          <label className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between text-sm font-medium">
              Monto en USDC
              {needsFunds ? <span className="text-xs font-normal text-muted-foreground">Libre: {formatUSD(free)}</span> : null}
            </span>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
              inputMode="decimal"
              placeholder="0.00"
              autoFocus
              className={`${inputClass} text-amount text-2xl`}
            />
          </label>
          {tooMuch ? <p className="text-sm text-danger">No te alcanza el saldo libre para ese monto.</p> : null}
          {action === 'convert' && value > 0 && !tooMuch ? (
            <p className="rounded-xl bg-tile p-3 text-sm text-muted-foreground">
              Recibes ≈{' '}
              <span className="font-semibold text-foreground">
                {(value * (1 - USDC_TO_LOCAL.fee) * USDC_TO_LOCAL.rate).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                {USDC_TO_LOCAL.currency}
              </span>{' '}
              · tasa {USDC_TO_LOCAL.rate}, comisión {USDC_TO_LOCAL.fee * 100}% · simulado
            </p>
          ) : null}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" size="lg" disabled={!canSave}>
              {saving ? 'Un momento…' : copy.cta}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
