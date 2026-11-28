import { cn } from '@/lib/utils'

export function TetherIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-tether text-[11px] font-bold leading-none text-white',
        className,
      )}
    >
      ₮
    </span>
  )
}

export function UsdtChip({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-black/25 py-1 pr-3 pl-1 text-sm font-semibold text-white',
        className,
      )}
    >
      <TetherIcon />
      USD₮
    </span>
  )
}
