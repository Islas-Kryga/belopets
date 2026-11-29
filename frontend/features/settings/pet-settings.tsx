'use client'

import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { api, useAction, usePets, useRules, useSettings, useStatus } from '@/core/hooks/use-belopets'
import { formatUSDShort } from '@/core/format'
import type { PetMode, RuleUpdate, SpikeRules, TaxieRules, WorkerPetType } from '@/core/types'
import { cn } from '@/lib/utils'
import { Card, CheckRow, ChoiceCards, ChoiceChips, Field, IconTile, ProtectionList, Stepper } from '@/components/common'
import { AlertsSettings } from '@/features/settings/alerts-settings'
import { NaturalRule } from '@/features/settings/natural-rule'

const MODES: readonly { id: PetMode; emoji: string; title: string; text: string }[] = [
  { id: 'cauteloso', emoji: '🐢', title: 'Cauteloso', text: 'Mueve poco y deja más libre.' },
  { id: 'equilibrado', emoji: '⚖️', title: 'Equilibrado', text: 'Lo justo según tu regla.' },
  { id: 'intenso', emoji: '🚀', title: 'Intenso', text: 'Pone a rendir todo lo que puede.' },
]

/* ---------- bloque plegable (misma idea que en Mis pets) ---------- */

function CollapsibleBlock({
  title,
  defaultOpen = false,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section aria-label={title}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-tile px-4 py-3.5 text-left outline-none hover:bg-tile/70 focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="truncate text-base font-semibold">{title}</span>
        <ChevronDown
          className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open ? <div className="mt-3">{children}</div> : null}
    </section>
  )
}

/* ---------- per-pet section ---------- */

function PetSection({
  type,
  children,
}: {
  type: WorkerPetType
  children: React.ReactNode
}) {
  const { data: pets = [] } = usePets()
  const run = useAction()
  // Si se llegó con #taxie / #piggie / #spike (desde Mis pets), nace abierto.
  const [open, setOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === `#${type}`,
  )
  const pet = pets.find((p) => p.type === type)
  if (!pet) return null

  const setCap = (maxPerMove: number) =>
    run(async () => {
      await api.updatePet(type, { maxPerMove })
      toast.success(`Tope actualizado. ${pet.name} no moverá más de ${formatUSDShort(maxPerMove)} por movimiento.`)
    })

  return (
    <Card as="section" padding="none" id={type} aria-labelledby={`${type}-title`} className="scroll-mt-24">
      <header className="flex items-center gap-3 border-b border-border p-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <IconTile icon={type} size="md" />
          <span className="min-w-0 flex-1">
            <span id={`${type}-title`} className="block font-semibold">
              {pet.name}
            </span>
            <span className="block truncate text-sm text-muted-foreground">{pet.job}</span>
          </span>
          <ChevronDown
            className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        <Switch
          checked={pet.enabled}
          aria-label={`Encender ${pet.name}`}
          onCheckedChange={() => run(async () => void (await api.togglePet(type)))}
        />
      </header>
      {open ? (
        <div className={cn('flex flex-col gap-5 p-4 transition-opacity', !pet.enabled && 'pointer-events-none opacity-50')}>
          {children}
          <Field label="Tope por movimiento">
            <Stepper label="Tope por movimiento" value={pet.maxPerMove} step={50} min={50} max={1000} format={formatUSDShort} onChange={setCap} />
          </Field>
        </div>
      ) : null}
    </Card>
  )
}

/* ---------- page body ---------- */

export function PetSettings() {
  const { data: rules } = useRules()
  const { data: status } = useStatus()
  const { data: settings } = useSettings()
  const run = useAction()
  const { theme, setTheme } = useTheme()
  const [name, setName] = useState(settings?.name ?? '')
  useEffect(() => {
    if (settings?.name !== undefined) setName(settings.name)
  }, [settings?.name])

  const saveName = () =>
    run(async () => {
      const trimmed = name.trim()
      if (!trimmed || trimmed === settings?.name) return
      await api.updateSettings({ name: trimmed })
      toast.success('Nombre actualizado.')
    })

  const save = (update: RuleUpdate, message: string) =>
    run(async () => {
      await api.updateRules(update)
      toast.success(message)
    })

  if (!rules) return null
  const { taxie, piggie, spike } = rules

  const toggleSpike = (key: keyof SpikeRules, label: string) => {
    const next = !spike[key]
    save({ petType: 'spike', rules: { [key]: next } }, next ? `Spike te avisará de ${label}.` : `Spike ya no vigila ${label}.`)
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-6">
        <PetSection type="taxie">
          <Field label="¿Qué porcentaje separo para impuestos?">
            <ChoiceChips
              label="Porcentaje de impuestos"
              options={[10, 15, 20, 25] as const}
              value={taxie.percent}
              format={(v) => `${v}%`}
              onChange={(percent: TaxieRules['percent']) =>
                save({ petType: 'taxie', rules: { percent } }, `Regla actualizada. Taxie separará ${percent}% de tus próximos pagos.`)
              }
            />
          </Field>
          <Field label="¿Cuándo?">
            <p className="text-sm text-muted-foreground">Cada vez que me pagan</p>
          </Field>
        </PetSection>

        <PetSection type="piggie">
          <Field label="Mantener libre al menos">
            <Stepper
              label="Mantener libre al menos"
              value={piggie.minFree}
              step={50}
              max={2000}
              format={formatUSDShort}
              onChange={(minFree) =>
                save({ petType: 'piggie', rules: { minFree } }, `Listo. Piggie siempre te dejará al menos ${formatUSDShort(minFree)} libres.`)
              }
            />
          </Field>
          <Field label="Mover a rendimiento hasta">
            <ChoiceChips
              label="Monto máximo a rendimiento"
              options={[50, 100, 200, 500] as const}
              value={piggie.maxToYield as 50 | 100 | 200 | 500}
              format={(v) => formatUSDShort(v)}
              onChange={(maxToYield) =>
                save({ petType: 'piggie', rules: { maxToYield } }, `Listo. Piggie moverá hasta ${formatUSDShort(maxToYield)} por pago.`)
              }
            />
          </Field>
          <div className="flex flex-col gap-2.5">
            <p className="text-sm font-medium">Modo</p>
            <ChoiceCards
              label="Modo de Piggie"
              options={MODES}
              value={piggie.mode}
              onChange={(mode) =>
                save({ petType: 'piggie', rules: { mode } }, `Piggie ahora está en modo ${MODES.find((m) => m.id === mode)?.title}.`)
              }
            />
          </div>
        </PetSection>

        <PetSection type="spike">
          <div className="flex flex-col gap-2.5">
            <p className="text-sm font-medium">Avisarme de</p>
            {(
              [
                ['duplicates', 'Cobros duplicados', 'cobros duplicados'],
                ['unused', 'Suscripciones sin uso en 60 días', 'suscripciones sin uso'],
                ['unusual', 'Gastos raros', 'gastos raros'],
              ] as const
            ).map(([key, title, label]) => (
              <CheckRow key={key} checked={spike[key]} onChange={() => toggleSpike(key, label)}>
                {title}
              </CheckRow>
            ))}
          </div>
        </PetSection>
      </div>

      <aside className="flex flex-col gap-6">
        <CollapsibleBlock title="General">
        <Card as="section">
          <label className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-tile p-3">
            <span>
              <span className="block text-sm font-medium">Pausar todos</span>
              <span className="block text-xs text-muted-foreground">Ningún pet podrá proponer nada.</span>
            </span>
            <Switch
              checked={Boolean(status?.paused)}
              className="data-checked:bg-danger"
              onCheckedChange={(checked: boolean) =>
                run(async () => {
                  await api.pauseAll(checked)
                  toast(checked ? 'Pets en pausa. Nada se moverá.' : 'Tus pets volvieron a trabajar.')
                })
              }
            />
          </label>
          <label className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-tile p-3">
            <span>
              <span className="block text-sm font-medium">Pedir mi aprobación siempre</span>
              <span className="block text-xs text-muted-foreground">Ningún pet mueve dinero sin tu sí. Este candado no se puede apagar.</span>
            </span>
            <Switch checked={settings?.requireApproval ?? true} disabled aria-label="Pedir mi aprobación siempre" />
          </label>
          <div className="mt-4">
            <Field label="Tope por día">
              <Stepper
                label="Tope por día"
                value={settings?.maxPerDay ?? 1000}
                step={100}
                min={100}
                max={5000}
                format={formatUSDShort}
                onChange={(maxPerDay) =>
                  run(async () => {
                    await api.updateSettings({ maxPerDay })
                    toast.success(`Tope por día actualizado. Tus pets no moverán más de ${formatUSDShort(maxPerDay)} al día.`)
                  })
                }
              />
            </Field>
          </div>
        </Card>
        </CollapsibleBlock>
        <CollapsibleBlock title="WhatsApp y tipo de cambio">
        <AlertsSettings />
        </CollapsibleBlock>
        <CollapsibleBlock title="Perfil">
        <Card as="section">
          <div className="mt-4 flex flex-col gap-4">
            <Field label="Nombre">
              <Input
                aria-label="Nombre"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={saveName}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                }}
                className="w-44"
              />
            </Field>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Belotag</dt>
                <dd className="font-medium text-primary">{settings?.belotag}</dd>
              </div>
              <p className="text-xs text-muted-foreground">Tu belotag no se puede cambiar aquí.</p>
            </dl>
          </div>
        </Card>
        </CollapsibleBlock>
        <CollapsibleBlock title="Apariencia" defaultOpen>
        <Card as="section">
          <div className="mt-4">
            <ChoiceChips
              label="Tema"
              options={['light', 'dark'] as const}
              value={theme === 'light' ? 'light' : 'dark'}
              format={(v) => (v === 'light' ? 'Claro' : 'Oscuro')}
              onChange={(v) => setTheme(v)}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Claro u oscuro, como te guste verlo.</p>
        </Card>
        </CollapsibleBlock>
        <CollapsibleBlock title="Cómo te protegemos">
        <Card as="section">
          <ProtectionList />
        </Card>
        </CollapsibleBlock>
        <CollapsibleBlock title="Escribe tu regla">
        <NaturalRule />
        </CollapsibleBlock>
      </aside>
    </div>
  )
}
