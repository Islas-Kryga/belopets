'use client'

import { NotificationBell } from '@/core/layout/notification-bell'
import { PauseAllButton } from '@/core/layout/pause-all-button'
import { InstallAppButton } from '@/core/layout/service-worker-register'
import { useSettings, useTotalBalance } from '@/core/hooks/use-belopets'
import { AnimatedAmount, Chip, Wordmark } from '@/components/common'

export function TopBar() {
  const { data: settings } = useSettings()
  const total = useTotalBalance()

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-8 md:py-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Wordmark className="mb-3 md:hidden" />
            <p className="text-sm text-muted-foreground">
              Hola, {settings?.name ?? 'Valeria'}{' '}
              <span className="font-semibold text-primary">{settings?.belotag}</span>
            </p>
            <p className="mt-0.5 text-2xl md:text-3xl" aria-live="polite">
              <span className="sr-only">Saldo total: </span>
              <AnimatedAmount value={total} suffix="USDC" />
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          <Chip className="font-medium text-muted-foreground" icon={<span aria-hidden className="size-1.5 rounded-full bg-warning" />}>
            Datos simulados
          </Chip>
          <NotificationBell />
          <PauseAllButton className="ml-auto h-8 px-3 text-xs md:ml-0 md:h-9 md:px-4 md:text-sm" />
          <InstallAppButton className="h-8 px-3 text-xs md:h-9 md:px-4 md:text-sm" />
        </div>
      </div>
    </header>
  )
}
