import { PendingProposals } from '@/features/approvals/pending-proposals'
import { MoneyCard } from '@/features/home/money-card'
import { StreakCard } from '@/features/home/streak-card'
import { TodayCard } from '@/features/home/today-card'
import { DailyChallenge } from '@/features/missions/daily-challenge'
import { RecentTransactions } from '@/features/wallet/recent-transactions'
import { WalletActions } from '@/features/wallet/wallet-actions'

/**
 * Cartera, simple: racha, tu dinero, acciones y un resumen de lo que espera tu sí.
 * Las tarjetas completas de aprobación viven solo en el Chat.
 * Lo demás vive donde toca: suscripciones y simulador en Mis pets,
 * lo de Pulpi en Chat, el historial completo en Historial.
 */
export default function WalletPage() {
  return (
    <div className="flex min-w-0 flex-col gap-8">
      <h1 className="sr-only">Cartera</h1>
      <StreakCard />
      <DailyChallenge />
      <MoneyCard />
      <TodayCard />
      <WalletActions />
      <PendingProposals summary />
      <RecentTransactions limit={3} />
    </div>
  )
}
