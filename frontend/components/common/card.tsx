import { cn } from '@/lib/utils'

const VARIANTS = {
  /** Standard belo card: #232323 with 1px border. */
  default: 'border border-border bg-card',
  /** Inner block inside a card (#2A2A2A), e.g. before/after boxes. */
  tile: 'bg-tile',
  /** Placeholder or "coming soon". */
  dashed: 'border border-dashed border-border',
} as const

const PADDING = { none: '', sm: 'p-3', md: 'p-4', lg: 'p-5 md:p-6' } as const

/**
 * Base surface for everything. `accent` adds a 4px left border in an agent color.
 */
export function Card({
  variant = 'default',
  padding = 'md',
  accent,
  as: Tag = 'div',
  className,
  style,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  variant?: keyof typeof VARIANTS
  padding?: keyof typeof PADDING
  accent?: string
  as?: 'div' | 'section' | 'article' | 'aside' | 'ul'
}) {
  return (
    <Tag
      className={cn('rounded-2xl', VARIANTS[variant], PADDING[padding], accent && 'border-l-4', className)}
      style={accent ? { borderLeftColor: accent, ...style } : style}
      {...props}
    />
  )
}
