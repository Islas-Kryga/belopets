'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Card, IconTile, SectionHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { ACTOR_NAMES } from '@/core/pets'
import { MONTHLY_DEBATE } from '@/core/mock-data'
import { useSettings } from '@/core/hooks/use-belopets'
import { formatUSD } from '@/core/format'

/**
 * The monthly pets debate: the pets discuss the month's stats and deliver
 * a final report. WhatsApp only gets the summary — the full debate lives here.
 */
export function MonthlyDebate() {
  const [sent, setSent] = useState(false)
  const { data: settings } = useSettings()
  const { month, lines, report } = MONTHLY_DEBATE
  const whatsappOn = settings?.whatsappReports ?? true

  const whatsappPreview = `Tu mes con tus pets: gastaste ${formatUSD(report.spentLess)} menos y ahorraste ${formatUSD(report.saved)}. Tus pets debatieron tu mes. Toca aquí para ver el debate completo.`

  const sendByWhatsApp = () => {
    setSent(true)
    toast('Reporte enviado por WhatsApp')
  }

  return (
    <div className="flex flex-col gap-8">
      <Card as="section" padding="lg" aria-label={`Debate de ${month}`}>
        <SectionHeader title="El debate" aside={<span className="text-sm text-muted-foreground">{month}</span>} />
        <div className="flex flex-col gap-4">
          {lines.map((line) => (
            <div key={`${line.pet}-${line.text.slice(0, 12)}`} className="flex items-start gap-3">
              <IconTile icon={line.pet} size="sm" alt={ACTOR_NAMES[line.pet]} />
              <div className="min-w-0 rounded-2xl bg-tile px-4 py-3">
                <p className="text-sm font-semibold">{ACTOR_NAMES[line.pet]}</p>
                <p className="mt-1 text-sm">{line.text}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card as="section" padding="lg" aria-label="Reporte final del mes">
        <SectionHeader title="Tu reporte final" />
        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Gastaste menos que el mes pasado</dt>
            <dd className="font-bold tabular-nums">{formatUSD(report.spentLess)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Gastaste más en suscripciones</dt>
            <dd className="font-bold tabular-nums">{formatUSD(report.subscriptionsMore)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Tus ingresos este mes</dt>
            <dd className="font-bold tabular-nums">
              {formatUSD(report.income)}{' '}
              <span className="text-xs font-semibold text-muted-foreground">
                {report.incomeDown ? '↓ bajaron' : '↑ subieron'}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <dt className="text-muted-foreground">Ahorraste este mes</dt>
            <dd className="font-bold tabular-nums text-primary">{formatUSD(report.saved)}</dd>
          </div>
        </dl>
      </Card>

      <Card as="section" padding="lg" aria-label="Enviar por WhatsApp">
        <SectionHeader title="Llévalo a WhatsApp" />
        <p className="rounded-2xl bg-tile px-4 py-3 text-sm">{whatsappPreview}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          Por WhatsApp solo llega el resumen. El debate completo se queda en la app.
        </p>
        {whatsappOn ? (
          <Button type="button" onClick={sendByWhatsApp} disabled={sent} className="mt-4">
            {sent ? <Check className="size-4" aria-hidden /> : <MessageCircle className="size-4" aria-hidden />}
            {sent ? 'Enviado por WhatsApp' : 'Enviar por WhatsApp'}
          </Button>
        ) : (
          <p className="mt-4 text-sm font-medium">
            El reporte por WhatsApp está apagado.{' '}
            <Link href="/configuracion" className="text-primary underline underline-offset-4">
              Actívalo en Configuración
            </Link>
          </p>
        )}
      </Card>
    </div>
  )
}
