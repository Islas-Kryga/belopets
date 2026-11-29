'use client'

import { KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { ChoiceChips, Chip, Overline } from '@/components/common'
import { Switch } from '@/components/ui/switch'
import { formatTime, formatUSDShort } from '@/core/format'
import { api, useAction, usePermissionLog, useTools } from '@/core/hooks/use-belopets'
import type { Pet } from '@/core/types'

const DAILY_CAPS = [100, 200, 400, 1000] as const

/**
 * Permisos of one pet: which tools of its catalog it may use, its caps and the log of every change.
 * The server rejects any tool outside the catalog (PERMISSION_DENIED) and any cap above the global one.
 */
export function PetPermissions({ pet }: { pet: Pet }) {
  const { data: tools = [] } = useTools()
  const { data: log = [] } = usePermissionLog(pet.type)
  const run = useAction()
  const allowed = pet.allowedTools ?? pet.tools
  const nameOf = (id: string) => tools.find((t) => t.id === id)?.name ?? id

  const save = (data: Parameters<typeof api.updatePet>[1], ok: string) =>
    run(async () => {
      try {
        await api.updatePet(pet.type, data)
        toast.success(ok)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Algo salió mal.')
      }
    })

  return (
    <details className="group border-t border-border pt-3 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold">
        <KeyRound className="size-4 text-muted-foreground" aria-hidden />
        Permisos
        <span className="font-normal text-muted-foreground">
          · {pet.tools.length} de {allowed.length} herramientas
        </span>
      </summary>

      <ul className="mt-3 flex flex-col gap-2.5">
        {allowed.map((id) => {
          const tool = tools.find((t) => t.id === id)
          const on = pet.tools.includes(id)
          return (
            <li key={id} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium">{tool?.name ?? id}</span>
                {tool?.movesMoney ? <span className="text-xs text-muted-foreground">Mueve dinero: siempre pide tu sí</span> : null}
              </span>
              <Switch
                checked={on}
                aria-label={`${on ? 'Quitar' : 'Dar'} permiso: ${tool?.name ?? id}`}
                onCheckedChange={(next: boolean) =>
                  save(
                    { tools: next ? [...pet.tools, id] : pet.tools.filter((t) => t !== id) },
                    next ? `${pet.name} ya puede usar «${nameOf(id)}».` : `${pet.name} ya no puede usar «${nameOf(id)}».`,
                  )
                }
              />
            </li>
          )
        })}
      </ul>

      {pet.maxPerMove > 0 ? (
        <div className="mt-4 flex flex-col gap-2">
          <Overline as="span">Topes</Overline>
          <p className="text-muted-foreground">
            {formatUSDShort(pet.maxPerMove)} por movimiento · {formatUSDShort(pet.dailyCap)} por día. El servidor nunca deja pasar
            de $500 por movimiento ni $1,000 por día.
          </p>
          <ChoiceChips
            label="Tope diario"
            options={DAILY_CAPS}
            value={(DAILY_CAPS as readonly number[]).includes(pet.dailyCap) ? (pet.dailyCap as (typeof DAILY_CAPS)[number]) : DAILY_CAPS[0]}
            format={(v) => `${formatUSDShort(v)} al día`}
            onChange={(dailyCap) => save({ dailyCap }, `Tope diario de ${pet.name}: ${formatUSDShort(dailyCap)}.`)}
          />
        </div>
      ) : null}

      <div className="mt-4 flex flex-col gap-1.5">
        <Overline as="span">Registro</Overline>
        {log.length ? (
          <ul className="flex flex-col gap-1">
            {log.slice(0, 5).map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3">
                <span>
                  <Chip size="sm" tone={l.action === 'granted' ? 'success' : 'neutral'}>
                    {l.action === 'granted' ? 'Dado' : 'Quitado'}
                  </Chip>{' '}
                  {nameOf(l.tool)}
                </span>
                <span className="text-xs text-muted-foreground">{formatTime(l.at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">Sin cambios todavía. Tiene los permisos de fábrica.</p>
        )}
      </div>
    </details>
  )
}
