'use client'

import { useState } from 'react'
import { Check, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Card, Chip, IconTile, SectionHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { formatUSD } from '@/core/format'
import { useMonthlyReport } from '@/core/hooks/use-belopets'
import { ACTOR_NAMES } from '@/core/pets'
import type { MonthlyReport } from '@/core/types'

const TOTALS: { key: keyof MonthlyReport['totals']; label: string; estimate?: boolean }[] = [
  { key: 'in', label: 'Entró' },
  { key: 'out', label: 'Salió' },
  { key: 'taxesSaved', label: 'Separado para impuestos', estimate: true },
  { key: 'yieldMoved', label: 'Puesto a rendir' },
  { key: 'yieldEarnedEstimate', label: 'Rendimiento del mes', estimate: true },
  { key: 'subscriptionsSaved', label: 'Frenado en suscripciones' },
]

/** El reporte del mes: tarjetas de totales, el debate en formato chat y el resumen para WhatsApp (simulado). */
export function MonthlyDebate() {
  const { data: report, error } = useMonthlyReport()
  const [sent, setSent] = useState(false)

  if (error) return <p className="text-sm text-danger">No pudimos armar tu reporte. Intenta de nuevo en un momento.</p>
  if (!report) return <p className="text-sm text-muted-foreground">Tus pets están revisando tu mes…</p>

  const { totals } = report
  const whatsappPreview = `Tu mes con tus pets (${report.period}): entraron ${formatUSD(totals.in)} y separaste ${formatUSD(totals.taxesSaved)} para impuestos. Toca aquí para ver el debate completo.`

  return (
    <div className="flex flex-col gap-8">
      <section aria-label={`Totales de ${report.period}`} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TOTALS.map((t) => (
          <Card key={t.key} padding="md" className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">{t.label}</span>
            <span className="text-lg font-bold tabular-nums">{formatUSD(totals[t.key])}</span>
            {t.estimate ? (
              <Chip size="sm" tone="estimate">
                Estimación
              </Chip>
            ) : null}
          </Card>
        ))}
      </section>

      <Card as="section" padding="lg" aria-label={`Debate de ${report.period}`}>
        <SectionHeader
          title="El debate"
          aside={<span className="text-sm text-muted-foreground first-letter:uppercase">{report.period}</span>}
        />
        <div className="flex flex-col gap-4">
          {report.debate.map((line, i) => (
            <div key={`${line.petType}-${i}`} className="flex items-start gap-3">
              <IconTile icon={line.petType} size="sm" alt={ACTOR_NAMES[line.petType]} />
              <div className="min-w-0 rounded-2xl bg-tile px-4 py-3">
                <p className="text-sm font-semibold">{ACTOR_NAMES[line.petType]}</p>
                <p className="mt-1 text-sm">{line.line}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          {report.source === 'llm' ? 'Redactado con IA a partir de tus cifras; cada número se revisó con código.' : 'Las cifras salen de tus movimientos.'}
        </p>
      </Card>

      <Card as="section" padding="lg" aria-label="Lo más importante">
        <SectionHeader title="Lo más importante" />
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
          {report.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </Card>

      <Card as="section" padding="lg" aria-label="Enviar por WhatsApp">
        <SectionHeader title="Llévalo a WhatsApp" />
        <p className="rounded-2xl bg-tile px-4 py-3 text-sm">{whatsappPreview}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          Por WhatsApp solo llega el resumen. El debate completo se queda en la app. En esta demo el envío es simulado.
        </p>
        <Button
          type="button"
          onClick={() => {
            setSent(true)
            toast('Demo: así llegaría el resumen a tu WhatsApp. No se envió nada.')
          }}
          disabled={sent}
          className="mt-4"
        >
          {sent ? <Check className="size-4" aria-hidden /> : <MessageCircle className="size-4" aria-hidden />}
          {sent ? 'Listo (simulado)' : 'Enviar por WhatsApp'}
        </Button>
      </Card>
    </div>
  )
}
