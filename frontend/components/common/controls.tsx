'use client'

import { Check, Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

const focus = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/60'

/** Single-choice pills (e.g. 10% · 15% · 20%). Selected = mint. */
export function ChoiceChips<T extends string | number>({
  options,
  value,
  onChange,
  format = (v) => String(v),
  label,
}: {
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  format?: (v: T) => string
  label: string
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={o === value}
          onClick={() => onChange(o)}
          className={cn(
            'min-w-14 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
            focus,
            o === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-tile hover:bg-tile/70',
          )}
        >
          {format(o)}
        </button>
      ))}
    </div>
  )
}

/** Big selectable cards (e.g. Cauteloso / Equilibrado / Intenso). */
export function ChoiceCards<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { id: T; emoji: string; title: string; text: string }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            'flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-colors',
            focus,
            value === o.id ? 'border-primary bg-primary/10' : 'border-border bg-tile hover:bg-tile/70',
          )}
        >
          <span className="text-2xl" aria-hidden>
            {o.emoji}
          </span>
          <span className="font-semibold">{o.title}</span>
          <span className="text-xs text-muted-foreground">{o.text}</span>
        </button>
      ))}
    </div>
  )
}

/** − value + control. `format` renders the value (defaults to plain number). */
export function Stepper({
  value,
  step,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  onChange,
  label,
  format = (v) => String(v),
}: {
  value: number
  step: number
  min?: number
  max?: number
  onChange: (v: number) => void
  label: string
  format?: (v: number) => string
}) {
  const btn = cn('flex size-10 items-center justify-center rounded-full bg-tile hover:bg-tile/70 disabled:opacity-40', focus)
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button type="button" className={btn} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} aria-label="Menos">
        <Minus className="size-4" />
      </button>
      <span className="text-amount w-20 text-center text-lg" aria-live="polite">
        {format(value)}
      </span>
      <button type="button" className={btn} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} aria-label="Más">
        <Plus className="size-4" />
      </button>
    </div>
  )
}

/** Full-width checkbox row on a tile. */
export function CheckRow({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onChange}
      className={cn('flex items-center gap-3 rounded-xl bg-tile p-3 text-left text-sm font-medium hover:bg-tile/70', focus)}
    >
      <span
        className={cn(
          'flex size-5 shrink-0 items-center justify-center rounded-md border',
          checked ? 'border-primary bg-primary text-primary-foreground' : 'border-tertiary',
        )}
      >
        {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
      </span>
      {children}
    </button>
  )
}

/** Label on the left, control on the right (stacks on mobile). */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-medium">{label}</p>
      {children}
    </div>
  )
}
