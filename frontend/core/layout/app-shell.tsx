import { BeloBotPanelProvider } from '@/features/belo-bot/belo-bot-panel'
import { BottomNav } from '@/core/layout/bottom-nav'
import { PauseBanner } from '@/core/layout/pause-banner'
import { Sidebar } from '@/core/layout/sidebar'
import { SimulateButton } from '@/core/layout/simulate-button'
import { TopBar } from '@/core/layout/top-bar'

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <BeloBotPanelProvider>
      <div className="flex min-h-dvh bg-background">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <PauseBanner />
          <TopBar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-36 md:px-8 md:pt-6 md:pb-24">{children}</main>
        </div>
        <BottomNav />
        <SimulateButton />
      </div>
    </BeloBotPanelProvider>
  )
}
