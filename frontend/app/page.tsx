import { BalanceCard } from '@/features/home/balance-card'
import { BeloBotCard } from '@/features/belo-bot/belo-bot-card'
import { HistoryList } from '@/features/history/history-list'
import { MoneySummary } from '@/features/home/money-summary'
import { PendingProposals } from '@/features/approvals/pending-proposals'

export default function HomePage() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <h1 className="sr-only">Inicio</h1>
      <div className="flex min-w-0 flex-col gap-8">
        <BalanceCard />
        <BeloBotCard />
        <PendingProposals />
        <div className="lg:hidden">
          <MoneySummary />
        </div>
        <HistoryList limit={5} />
      </div>
      <aside className="hidden lg:block" aria-label="Resumen">
        <div className="sticky top-6">
          <MoneySummary />
        </div>
      </aside>
    </div>
  )
}
