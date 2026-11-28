import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        'inline-flex items-baseline gap-1.5 rounded-lg text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
        className,
      )}
      aria-label="belo Belopets, ir a cartera"
    >
      <span className="font-extrabold tracking-tight">belo</span>
      <span className="text-tertiary" aria-hidden>
        ·
      </span>
      <span className="font-medium text-muted-foreground">Belopets</span>
    </Link>
  )
}
