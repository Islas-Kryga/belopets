'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useSWRConfig } from 'swr'
import { Bell } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { api } from '@/core/api'
import { useNotifications } from '@/core/hooks/use-belopets'
import { cn } from '@/lib/utils'

/** Campana de la barra superior: cada aviso trae un botón que lleva a resolverlo. */
export function NotificationBell() {
  const { data: notes = [] } = useNotifications()
  const { mutate } = useSWRConfig()
  const [open, setOpen] = useState(false)
  const unread = notes.filter((n) => !n.read).length

  const go = async (id: string) => {
    setOpen(false)
    try {
      await mutate('/notifications', await api.markNotificationRead(id), { revalidate: false })
    } catch {
      // Marcar como leído es cosmético: si falla, el aviso sigue ahí.
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        className="relative size-8 md:size-9"
        aria-label={unread ? `Avisos: ${unread} sin leer` : 'Avisos'}
        onClick={() => setOpen(true)}
      >
        <Bell aria-hidden />
        {unread ? (
          <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
            {unread}
          </span>
        ) : null}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto border-border bg-card sm:max-w-md">
          <SheetHeader className="p-5 pb-3">
            <SheetTitle>Avisos</SheetTitle>
            <SheetDescription>Ninguno mueve dinero: cada botón te lleva a donde decides tú.</SheetDescription>
          </SheetHeader>
          {notes.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">No tienes avisos.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border px-5 pb-5">
              {notes.map((n) => (
                <li key={n.id} className="flex flex-col gap-2 py-4">
                  <p className={cn('flex items-center gap-2 font-semibold text-pretty', n.read && 'font-medium text-muted-foreground')}>
                    {!n.read ? <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" /> : null}
                    {n.title}
                    {!n.read ? <span className="sr-only">(sin leer)</span> : null}
                  </p>
                  <p className="text-sm text-muted-foreground text-pretty">{n.body}</p>
                  <Link href={n.cta.href} onClick={() => go(n.id)} className={buttonVariants({ size: 'sm', className: 'self-start' })}>
                    {n.cta.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
