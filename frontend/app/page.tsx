import { PendingProposals } from '@/features/approvals/pending-proposals'
import { MoneyCard } from '@/features/home/money-card'
import { StreakCard } from '@/features/home/streak-card'
import { RecentTransactions } from '@/features/wallet/recent-transactions'
import { WalletActions } from '@/features/wallet/wallet-actions'

/**
 * Cartera, simple: racha, tu dinero, acciones y lo que espera tu sí.
 * Lo demás vive donde toca: suscripciones y simulador en Mis pets,
 * lo de Pupi en Chat, el historial completo en Historial.
 */
export default function WalletPage() {
  return (
    <div className="flex min-w-0 flex-col gap-8">
      <h1 className="sr-only">Cartera</h1>
      <StreakCard />
      <MoneyCard />
      <WalletActions />
      <PendingProposals />
      <RecentTransactions limit={3} />
    </div>
  )
}
