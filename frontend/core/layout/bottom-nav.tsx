'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useBeloBotPanel } from '@/features/belo-bot/belo-bot-panel'
import { usePendingCount } from '@/core/hooks/use-belopets'
import { NAV_ITEMS, isActive } from '@/core/nav'
import { PET_IMAGES } from '@/core/pets'
import { cn } from '@/lib/utils'

function NavLink({ item, pathname }: { item: (typeof NAV_ITEMS)[number]; pathname: string }) {
  const active = isActive(pathname, item.href)
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[10.5px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/70',
        active ? 'text-primary' : 'text-muted-foreground',
      )}
    >
      <Icon className="size-[22px]" aria-hidden />
      {item.label}
    </Link>
  )
}

export function BottomNav() {
  const pathname = usePathname()
  const { setOpen } = useBeloBotPanel()
  const pending = usePendingCount()
  const [first, second, third, fourth] = NAV_ITEMS

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-md items-end px-2 pt-1 pb-1.5">
        <NavLink item={first} pathname={pathname} />
        <NavLink item={second} pathname={pathname} />
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={pending > 0 ? `Abrir Belo Bot, ${pending} propuestas por aprobar` : 'Abrir Belo Bot'}
            className="relative -mt-7 flex size-16 items-center justify-center rounded-full bg-violet ring-[3px] ring-primary ring-offset-4 ring-offset-background outline-none focus-visible:ring-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PET_IMAGES.belo} alt="" className="size-10" draggable={false} />
            {pending > 0 ? (
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-warning text-[11px] font-bold text-black">
                {pending}
              </span>
            ) : null}
          </button>
        </div>
        <NavLink item={third} pathname={pathname} />
        <NavLink item={fourth} pathname={pathname} />
      </div>
    </nav>
  )
}
