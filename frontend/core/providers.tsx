'use client'

import { ThemeProvider } from 'next-themes'
import { useState } from 'react'
import { SWRConfig } from 'swr'
import { Toaster } from '@/components/ui/sonner'
import { fetcher } from '@/core/api'
import { useProposalPolling } from '@/core/hooks/use-belopets'
import { USE_MOCK } from '@/core/config'
import { ServiceWorkerRegister } from '@/core/layout/service-worker-register'
import { mockSnapshot } from '@/core/mock-data'

/** With the real backend, keeps proposals fresh. The mock has no one else writing, so it does not poll. */
function ProposalPoller() {
  useProposalPolling()
  return null
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [fallback] = useState(() => (USE_MOCK ? mockSnapshot() : {}))

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <SWRConfig value={{ fetcher, fallback, revalidateOnFocus: false }}>
        {children}
        <Toaster position="top-center" />
        <ServiceWorkerRegister />
        {!USE_MOCK && <ProposalPoller />}
      </SWRConfig>
    </ThemeProvider>
  )
}
