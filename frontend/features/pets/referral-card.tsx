'use client'

import { Check, Copy, Gift, Users } from 'lucide-react'
import { toast } from 'sonner'
import { useReferral } from '@/core/hooks/use-belopets'
import { Card, SectionHeader } from '@/components/common'
import { Button } from '@/components/ui/button'

/**
 * Referidos de Belo en una sola tarjeta: tu código, lo que ganas y lo que
 * falta para que te paguen. Sin pantallas nuevas ni texto largo.
 */
export function ReferralCard() {
  const { data: referral } = useReferral()
  if (!referral) return null
  const done = referral.missions.filter((m) => m.done).length

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(referral.code)
      toast.success('Código copiado. Compártelo con tu amigo.')
    } catch {
      toast.error('No se pudo copiar el código.')
    }
  }

  return (
    <Card as="section" padding="lg" aria-label="Refiere y gana">
      <SectionHeader
        title="Refiere y gana"
        aside={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-sm font-semibold text-primary">
            <Gift className="size-4" aria-hidden />
            USDT {referral.referrerReward} por amigo
          </span>
        }
      />
      <p className="text-sm text-muted-foreground">
        Tu amigo recibe USDT {referral.referredReward} al completar sus misiones. Tú ganas USDT {referral.referrerReward} cuando las termina.
      </p>
      <div className="mt-4 flex items-center gap-3">
        <code className="rounded-lg bg-tile px-3 py-2 text-base font-bold">{referral.code}</code>
        <Button variant="secondary" size="sm" onClick={copyCode}>
          <Copy className="size-4" aria-hidden />
          Copiar código
        </Button>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-sm font-medium">
        <Users className="size-4" aria-hidden />
        {referral.invited} amigos invitados · USDT {referral.earned} ganados · {done} de {referral.missions.length} misiones listas
      </p>
      <ul className="mt-2 space-y-1">
        {referral.missions.map((m) => (
          <li key={m.id} className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {m.done ? <Check className="size-4 text-primary" aria-hidden /> : <span className="size-4 rounded-full border border-border" aria-hidden />}
            {m.title}
          </li>
        ))}
      </ul>
    </Card>
  )
}
