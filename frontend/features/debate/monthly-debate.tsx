'use client'

import { useEffect, useState } from 'react'
import { Check, MessageCircle, Volume2, VolumeX } from 'lucide-react'
import { toast } from 'sonner'
import { Card, Chip, IconTile, SectionHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { formatUSD } from '@/core/format'
import { useMonthlyReport, useWeeklyReport } from '@/core/hooks/use-belopets'
import { RecommendationItem } from '@/features/home/recommendations'
import { MonthlyCharts } from '@/features/debate/monthly-charts'
import { ACTOR_NAMES } from '@/core/pets'
import type { MonthlyReport, WeeklyReport } from '@/core/types'
import { cn } from '@/lib/utils'

const TOTALS: { key: keyof MonthlyReport['totals']; label: string; estimate?: boolean }[] = [
  { key: 'in', label: 'Entró' },
  { key: 'out', label: 'Salió' },
  { key: 'taxesSaved', label: 'Separado para impuestos', estimate: true },
  { key: 'yieldMoved', label: 'Puesto a rendir' },
  { key: 'yieldEarnedEstimate', label: 'Rendimiento estimado', estimate: true },
  { key: 'subscriptionsSaved', label: 'Frenado en suscripciones' },
]

type View = 'mes' | 'semana'

/** Mes o semana (coach semanal): mismas cifras por código y el mismo debate, sobre otro periodo. */
export function MonthlyDebate() {
  const [view, setView] = useState<View>('mes')
  const monthly = useMonthlyReport()
  const weekly = useWeeklyReport(view === 'semana')
  const { data: report, error } = view === 'mes' ? monthly : weekly

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="Periodo del reporte" className="flex gap-2">
        {(['mes', 'semana'] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cn('rounded-full px-4 py-2 text-sm font-medium', view === v ? 'bg-primary text-primary-foreground' : 'bg-tile text-foreground')}
          >
            {v === 'mes' ? 'Mi mes' : 'Coach de la semana'}
          </button>
        ))}
      </div>
      {error ? (
        <p className="text-sm text-danger">No pudimos armar tu reporte. Intenta de nuevo en un momento.</p>
      ) : !report ? (
        <p className="text-sm text-muted-foreground">Tus pets están revisando tus números…</p>
      ) : (
        <ReportBody report={report} view={view} />
      )}
    </div>
  )
}

/** Pulpi te lee tu mes en voz alta (~20 s): usa la voz del propio navegador, sin backend. */
function SpeakMonthButton({ totals }: { totals: MonthlyReport['totals'] }) {
  const [supported, setSupported] = useState(false)
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    setSupported('speechSynthesis' in window)
    return () => window.speechSynthesis?.cancel()
  }, [])

  if (!supported) return null

  const speak = () => {
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const say = (v: number) => `${Math.round(v).toLocaleString('es-MX')} dólares`
    const caja = Math.max(0, totals.in - totals.out - totals.taxesSaved - totals.yieldMoved)
    const ahorro = totals.yieldEarnedEstimate + totals.subscriptionsSaved
    const text = `Este mes entraron ${say(totals.in)}. Salieron ${say(totals.out)}. Taxie separó ${say(totals.taxesSaved)} para impuestos. Piggie puso ${say(totals.yieldMoved)} a rendir. Belopets te ahorró ${say(ahorro)}. En caja te quedan ${say(caja)}.`
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'es-MX'
    const voices = window.speechSynthesis.getVoices()
    const voice =
      voices.find((v) => v.lang?.toLowerCase().startsWith('es-mx')) ?? voices.find((v) => v.lang?.toLowerCase().startsWith('es'))
    if (voice) utterance.voice = voice
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  return (
    <Button type="button" variant="outline" onClick={speak} aria-label={speaking ? 'Parar la lectura de tu mes' : 'Escuchar mi mes en voz alta'}>
      {speaking ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
      {speaking ? 'Parar' : 'Escuchar mi mes'}
    </Button>
  )
}

function ReportBody({ report, view }: { report: MonthlyReport | WeeklyReport; view: View }) {
  const [sent, setSent] = useState(false)
  const { totals } = report
  const recs = 'recommendations' in report ? report.recommendations : []
  const whatsappPreview = `${view === 'mes' ? 'Tu mes' : 'Tu semana'} con tus pets (${report.period}): entraron ${formatUSD(totals.in)} y separaste ${formatUSD(totals.taxesSaved)} para impuestos. Toca aquí para ver el debate completo.`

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

      <div className="flex">
        <SpeakMonthButton totals={totals} />
      </div>

      <MonthlyCharts totals={totals} />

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

      {recs.length > 0 ? (
        <Card as="section" padding="lg" aria-label="Tu coach de la semana">
          <SectionHeader title="Para la próxima semana" />
          <ul className="divide-y divide-border">
            {recs.map((r) => (
              <RecommendationItem key={r.id} r={r} />
            ))}
          </ul>
        </Card>
      ) : null}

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
