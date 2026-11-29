'use client'

import { usePathname } from 'next/navigation'
import { Wordmark } from '@/components/common'
import { BeloBotPanelProvider } from '@/features/belo-bot/belo-bot-panel'
import { BottomNav } from '@/core/layout/bottom-nav'
import { PauseBanner } from '@/core/layout/pause-banner'
import { Sidebar } from '@/core/layout/sidebar'
import { TopBar } from '@/core/layout/top-bar'

export function AppShell({ children }: { children: React.ReactNode }) {
  // Sign-in screen: just the brand and the form. The bars' buttons need an account to work.
  if (usePathname() === '/entrar')
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 bg-background px-4 py-8">
        <Wordmark className="self-center" />
        {children}
      </main>
    )

  return (
    <BeloBotPanelProvider>
      <div className="flex min-h-dvh bg-background">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <PauseBanner />
          <TopBar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-36 md:px-8 md:pt-6 md:pb-10">{children}</main>
        </div>
        <BottomNav />
      </div>
    </BeloBotPanelProvider>
  )
}
