'use client'

import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { api, useAction, useFxQuote, useSettings } from '@/core/hooks/use-belopets'
import type { Settings } from '@/core/types'
import { Card, Field, Stepper } from '@/components/common'

/** Avisos: el reporte por WhatsApp y la alerta de tipo de cambio. Dos tarjetas, sin texto largo. */
export function AlertsSettings() {
  const { data: settings } = useSettings()
  const { data: quote } = useFxQuote()
  const run = useAction()
  const rate = quote?.rate
  const threshold = settings?.fxAlertThreshold ?? 17.5
  const enabled = settings?.fxAlertEnabled ?? false
  const goodMoment = enabled && rate !== undefined && rate <= threshold

  const save = (update: Partial<Settings>, message: string) =>
    run(async () => {
      await api.updateSettings(update)
      toast.success(message)
    })

  return (
    <>
      <Card as="section">
        <h2 className="font-semibold">Reporte por WhatsApp</h2>
        <label className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-tile p-3">
          <span>
            <span className="block text-sm font-medium">Enviar el reporte por WhatsApp</span>
            <span className="block text-xs text-muted-foreground">Solo llega el resumen. El debate completo se queda en la app.</span>
          </span>
          <Switch
            checked={settings?.whatsappReports ?? true}
            aria-label="Enviar el reporte por WhatsApp"
            onCheckedChange={(checked: boolean) =>
              save({ whatsappReports: checked }, checked ? 'El reporte te llegará por WhatsApp.' : 'Ya no te llegará el reporte por WhatsApp.')
            }
          />
        </label>
      </Card>
      <Card as="section">
        <h2 className="font-semibold">Alerta de tipo de cambio</h2>
        <p className="mt-3 text-sm text-muted-foreground">Hoy 1 USD₮ = {rate !== undefined ? `${rate.toFixed(2)} MXN` : '…'}</p>
        <label className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-tile p-3">
          <span>
            <span className="block text-sm font-medium">Avísame cuando baje</span>
            <span className="block text-xs text-muted-foreground">Te aviso cuando sea buen momento para convertir.</span>
          </span>
          <Switch
            checked={enabled}
            aria-label="Avísame cuando baje el dólar"
            onCheckedChange={(checked: boolean) =>
              save({ fxAlertEnabled: checked }, checked ? 'Te avisaré cuando el dólar baje.' : 'Alerta de tipo de cambio apagada.')
            }
          />
        </label>
        <div className="mt-4">
          <Field label="Avísame cuando 1 USD₮ valga menos de">
            <Stepper
              label="Umbral de la alerta de tipo de cambio"
              value={threshold}
              step={0.5}
              min={15}
              max={20}
              format={(v) => `${v.toFixed(1)} MXN`}
              onChange={(fxAlertThreshold) =>
                save({ fxAlertThreshold }, `Listo. Te avisaré cuando 1 USD₮ valga menos de ${fxAlertThreshold.toFixed(1)} MXN.`)
              }
            />
          </Field>
        </div>
        {goodMoment && (
          <p className="mt-3 rounded-xl bg-primary/12 px-3 py-2 text-sm font-medium text-primary">
            Buen momento para convertir: la tasa está en {rate?.toFixed(2)} MXN.
          </p>
        )}
      </Card>
    </>
  )
}
