import { PendingProposals } from '@/features/approvals/pending-proposals'
import { BeloBotCard } from '@/features/belo-bot/belo-bot-card'
import { AntExpenses } from '@/features/home/ant-expenses'
import { BalanceCard } from '@/features/home/balance-card'
import { MoneySummary } from '@/features/home/money-summary'
import { Simulator } from '@/features/home/simulator'
import { ProactiveBudget } from '@/features/home/proactive-budget'
import { Recommendations } from '@/features/home/recommendations'
import { UpcomingCharges } from '@/features/home/upcoming-charges'
import { StreakCard } from '@/features/home/streak-card'
import { TodayCard } from '@/features/home/today-card'
import { DailyChallenge } from '@/features/missions/daily-challenge'
import { PetMoods } from '@/features/missions/pet-moods'
import { RecentTransactions } from '@/features/wallet/recent-transactions'
import { WalletActions } from '@/features/wallet/wallet-actions'

/** Cartera: balance, quick actions (Ingresar / Enviar / Convertir / Resumen) and recent transactions. */
export default function WalletPage() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <h1 className="sr-only">Cartera</h1>
      <div className="flex min-w-0 flex-col gap-8">
        <TodayCard />
        <StreakCard />
        <DailyChallenge />
        <BalanceCard />
        <WalletActions />
        <PendingProposals />
        <PetMoods />
        <ProactiveBudget />
        <Recommendations />
        <AntExpenses />
        <Simulator />
        <UpcomingCharges />
        <RecentTransactions limit={6} />
        <BeloBotCard />
      </div>
      <aside className="hidden lg:block" aria-label="Resumen">
        <div className="sticky top-6">
          <MoneySummary />
        </div>
      </aside>
    </div>
  )
}
