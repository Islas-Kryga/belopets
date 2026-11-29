'use client'

import { Loader2 } from 'lucide-react'
import { ThemeProvider } from 'next-themes'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AUTH_ENABLED, useSession } from '@/core/auth'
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

/** With accounts on, every screen but /entrar needs a signed-in user (each account lives in Supabase). */
function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, ready } = useSession()
  const path = usePathname()
  const router = useRouter()
  const open = USE_MOCK || !AUTH_ENABLED || path === '/entrar'
  useEffect(() => {
    if (!open && ready && !session) router.replace('/entrar')
  }, [open, ready, session, router])
  if (open) return children
  if (!session)
    return (
      <div className="grid min-h-dvh place-items-center" aria-label="Cargando">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
      </div>
    )
  return (
    <>
      {children}
      <ProposalPoller />
    </>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [fallback] = useState(() => (USE_MOCK ? mockSnapshot() : {}))

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <SWRConfig value={{ fetcher, fallback, revalidateOnFocus: false }}>
        <AuthGate>{children}</AuthGate>
        <Toaster position="top-center" />
        <ServiceWorkerRegister />
        {!USE_MOCK && !AUTH_ENABLED && <ProposalPoller />}
      </SWRConfig>
    </ThemeProvider>
  )
}
