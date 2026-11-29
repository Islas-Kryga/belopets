'use client'

import { NotificationBell } from '@/core/layout/notification-bell'
import { PauseAllButton } from '@/core/layout/pause-all-button'
import { InstallAppButton } from '@/core/layout/service-worker-register'
import { SimulateButton } from '@/core/layout/simulate-button'
import Link from 'next/link'
import { useSWRConfig } from 'swr'
import { AUTH_ENABLED, supabase, useSession } from '@/core/auth'
import { useSettings } from '@/core/hooks/use-belopets'
import { Chip, Wordmark } from '@/components/common'
import { Button, buttonVariants } from '@/components/ui/button'

const SMALL = 'h-8 px-3 text-xs md:h-9 md:px-4 md:text-sm'

/** Entrar con tu cuenta (dinero virtual) o salir y volver a la demo. */
function AccountButton() {
  const { session, ready } = useSession()
  const { mutate } = useSWRConfig()
  if (!AUTH_ENABLED || !ready) return null
  if (!session) {
    return (
      <Link href="/entrar" className={buttonVariants({ variant: 'outline', className: SMALL })}>
        Crear cuenta
      </Link>
    )
  }
  return (
    <Button
      type="button"
      variant="ghost"
      className={SMALL}
      onClick={async () => {
        await supabase?.auth.signOut()
        await mutate(() => true, undefined, { revalidate: true })
      }}
    >
      Salir
    </Button>
  )
}

export function TopBar() {
  const { data: settings } = useSettings()
  const { session } = useSession()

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
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          <Chip className="font-medium text-muted-foreground" icon={<span aria-hidden className="size-1.5 rounded-full bg-warning" />}>
            {session ? 'Dinero virtual' : 'Datos simulados'}
          </Chip>
          <AccountButton />
          <NotificationBell />
          <SimulateButton className="h-8 px-3 text-xs md:h-9 md:px-4 md:text-sm" />
          <PauseAllButton className="ml-auto h-8 px-3 text-xs md:ml-0 md:h-9 md:px-4 md:text-sm" />
          <InstallAppButton className="h-8 px-3 text-xs md:h-9 md:px-4 md:text-sm" />
        </div>
      </div>
    </header>
  )
}
