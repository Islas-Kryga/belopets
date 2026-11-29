import { Server } from 'lucide-react'
import { cn } from '@/lib/utils'

const TONES = {
  /** Neutral info: rules, filters off, labels. */
  neutral: 'bg-tile text-foreground',
  /** Waiting for the user's yes. */
  pending: 'bg-warning text-warning-foreground',
  /** Done / active. */
  success: 'bg-primary text-primary-foreground',
  /** Paused / blocked / rejected. */
  danger: 'bg-danger/15 text-danger',
  /** Estimates (taxes, yield). Never promise exact numbers. */
  estimate: 'border border-warning/40 text-warning',
  /** Auditor seal. */
  auditor: 'bg-auditor/10 text-auditor-text',
  /** On top of a gradient hero card. */
  glass: 'bg-white/25 text-white backdrop-blur-sm',
  /** Darker glass on gradients. */
  glassDark: 'bg-black/25 text-white backdrop-blur-sm',
} as const

export type ChipTone = keyof typeof TONES

/** Small pill for status, rules and labels. */
export function Chip({
  tone = 'neutral',
  dot,
  icon,
  size = 'md',
  className,
  children,
}: {
  tone?: ChipTone
  dot?: boolean
  icon?: React.ReactNode
  size?: 'sm' | 'md'
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full font-semibold whitespace-nowrap [&_svg]:size-3.5',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        TONES[tone],
        className,
      )}
    >
      {dot ? <span aria-hidden className="size-1.5 rounded-full bg-current" /> : null}
      {icon}
      {children}
    </span>
  )
}

/** Marks data that comes from the simulated Belo MCP. */
export function McpBadge() {
  return (
    <Chip size="sm" icon={<Server aria-hidden />} className="text-muted-foreground">
      Belo MCP · simulado
    </Chip>
  )
}
