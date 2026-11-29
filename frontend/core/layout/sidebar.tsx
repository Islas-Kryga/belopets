'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { NAV_ITEMS, isActive } from '@/core/nav'
import { cn } from '@/lib/utils'
import { ProtectionList, Wordmark } from '@/components/common'

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border px-4 py-6 md:flex">
      <Wordmark className="px-3" />
      <nav aria-label="Principal" className="mt-10">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href)
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/70',
                    active ? 'bg-card text-primary' : 'text-muted-foreground hover:bg-card/60 hover:text-foreground',
                  )}
                >
                  {active ? (
                    <span aria-hidden className="absolute top-1/2 left-0 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
                  ) : null}
                  <Icon className="size-5" aria-hidden />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      {pathname === '/' ? (
        <div className="mt-auto rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Cómo te protegemos</p>
          <ProtectionList compact className="mt-3" />
        </div>
      ) : null}
    </aside>
  )
}
