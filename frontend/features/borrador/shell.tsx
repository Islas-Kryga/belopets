'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, useContext, useState } from 'react'
import { Bell, FlaskConical, House, MessageCircle, PawPrint, Pause, Play, ReceiptText, UserRound, X } from 'lucide-react'
import { Chip, McpBadge } from '@/components/common'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatUSD } from '@/core/format'
import { cn } from '@/lib/utils'
import { BALANCE, NOTIFICATIONS, PROPOSALS } from './data'

const Paused = createContext<{ paused: boolean; setPaused: (v: boolean) => void }>({ paused: false, setPaused: () => {} })
/** Pausar todos del borrador: cambia todas sus pantallas al estado en pausa. */
export const usePaused = () => useContext(Paused)

export const B = '/borrador'

const NAV = [
  { href: `${B}/inicio`, label: 'Inicio', icon: House, sub: ['Cajitas'] },
  { href: `${B}/pets`, label: 'Pets', icon: PawPrint, sub: ['Reglas', 'Permisos', 'Tarjeta virtual'] },
  { href: `${B}/pupi`, label: 'Pulpi', icon: MessageCircle, sub: [] },
  { href: `${B}/actividad`, label: 'Actividad', icon: ReceiptText, sub: ['Recibos', 'Mi mes'] },
  { href: `${B}/tu`, label: 'Tú', icon: UserRound, sub: ['Racha y misiones', 'Lo que Pulpi sabe', 'Configuración'] },
]

/**
 * Capa a pantalla completa sobre la app real: el borrador se navega sin tocar
 * ninguna pantalla actual. `data-borrador-scroll` lo usa el script de capturas.
 */
export function BorradorShell({ children }: { children: React.ReactNode }) {
  const [paused, setPaused] = useState(false)
  const [bell, setBell] = useState(false)
  const path = usePathname()
  const bare = path.startsWith(`${B}/bienvenida`)
  const active = (href: string) => path.startsWith(href)

  return (
    <Paused.Provider value={{ paused, setPaused }}>
      <div data-borrador-scroll className="fixed inset-0 z-[70] overflow-y-auto bg-background text-foreground">
        <div className="flex min-h-11 items-center justify-between gap-3 bg-warning px-4 py-1.5 text-xs font-semibold text-warning-foreground">
          <span>Borrador de UX · no es la app real</span>
          <span className="flex gap-4">
            <Link href={B} className="underline underline-offset-2">Índice</Link>
            <Link href="/" className="underline underline-offset-2">Volver a la app</Link>
          </span>
        </div>

        {bare ? (
          children
        ) : (
          <div className="md:grid md:grid-cols-[232px_1fr]">
            <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-border p-4 md:flex">
              <p className="mb-4 px-2 text-lg font-bold">Belopets</p>
              {NAV.map((n) => (
                <div key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active(n.href) ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold hover:bg-muted',
                      active(n.href) && 'bg-tile',
                    )}
                  >
                    <n.icon className="size-5" aria-hidden />
                    {n.label}
                    {n.label === 'Pulpi' && <Chip size="sm" tone="pending" className="ml-auto">{PROPOSALS.length}</Chip>}
                  </Link>
                  {n.sub.map((s) => (
                    <p key={s} className="py-1 pl-11 text-xs text-muted-foreground">{s}</p>
                  ))}
                </div>
              ))}
            </aside>

            <div className="flex min-h-dvh flex-col pb-24 md:pb-8">
              <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
                <div className="flex items-center gap-2 px-4 py-2 md:px-8">
                  <div className="mr-auto">
                    <p className="text-xs text-muted-foreground">Tu saldo<span className="sm:hidden"> · datos simulados</span></p>
                    <p className="text-base font-bold tabular-nums">{formatUSD(BALANCE.total)}</p>
                  </div>
                  <Chip size="sm" icon={<FlaskConical aria-hidden />} className="hidden sm:inline-flex">Datos simulados</Chip>
                  <span className="hidden md:inline-flex"><McpBadge /></span>
                  <div className="relative">
                    <Button
                      variant="ghost"
                      className="size-11 p-0"
                      aria-label={`Avisos: ${NOTIFICATIONS.length} nuevos`}
                      aria-expanded={bell}
                      onClick={() => setBell(!bell)}
                    >
                      <Bell className="size-5" aria-hidden />
                      <span aria-hidden className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-danger text-[10px] font-bold text-white">
                        {NOTIFICATIONS.length}
                      </span>
                    </Button>
                    {bell && (
                      <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-border bg-elevated p-2 shadow-xl">
                        <div className="flex items-center justify-between px-2 py-1">
                          <p className="text-sm font-bold">Avisos</p>
                          <Button variant="ghost" className="size-11 p-0" aria-label="Cerrar avisos" onClick={() => setBell(false)}>
                            <X className="size-4" aria-hidden />
                          </Button>
                        </div>
                        <ul className="flex flex-col">
                          {NOTIFICATIONS.map((n) => (
                            <li key={n.id} className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm hover:bg-muted">
                              <span className="flex-1">{n.text}</span>
                              <Link href={`${B}/aprobar`} onClick={() => setBell(false)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                                {n.action}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <Button
                    variant={paused ? 'default' : 'danger-outline'}
                    className="h-11 px-3"
                    aria-pressed={paused}
                    onClick={() => setPaused(!paused)}
                  >
                    {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
                    {paused ? 'Reanudar' : 'Pausar todos'}
                  </Button>
                </div>
                {paused && (
                  <div role="status" className="flex items-center gap-2 bg-danger px-4 py-2 text-sm font-semibold text-white md:px-8">
                    <Pause className="size-4 shrink-0" aria-hidden />
                    En pausa: tus pets no proponen nada nuevo. Lo que ya aprobaste sigue igual.
                  </div>
                )}
              </header>

              <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 md:px-8 md:py-8">{children}</main>
            </div>

            <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
              <ul className="grid grid-cols-5">
                {NAV.map((n) => {
                  const center = n.label === 'Pulpi'
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        aria-current={active(n.href) ? 'page' : undefined}
                        className={cn(
                          'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
                          active(n.href) ? 'text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        <span
                          className={cn(
                            'relative grid place-items-center',
                            center ? '-mt-5 size-12 rounded-full bg-violet text-white shadow-lg' : 'size-6',
                          )}
                        >
                          <n.icon className={center ? 'size-6' : 'size-5'} aria-hidden />
                          {center && (
                            <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-warning text-[10px] font-bold text-warning-foreground">
                              {PROPOSALS.length}
                            </span>
                          )}
                        </span>
                        {n.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>
          </div>
        )}
      </div>
    </Paused.Provider>
  )
}
