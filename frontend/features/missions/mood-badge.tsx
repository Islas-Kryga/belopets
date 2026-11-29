import { Eye, Frown, Meh, Moon, Smile, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Mood } from '@/core/types'

const MOODS: Record<Mood, { label: string; icon: LucideIcon; className: string }> = {
  feliz: { label: 'Feliz', icon: Smile, className: 'bg-primary/12 text-primary' },
  tranquilo: { label: 'Tranquilo', icon: Meh, className: 'bg-tile text-muted-foreground' },
  atento: { label: 'Te espera', icon: Eye, className: 'bg-tertiary/12 text-tertiary' },
  preocupado: { label: 'Preocupado', icon: Frown, className: 'bg-danger/10 text-danger' },
  dormido: { label: 'Dormido', icon: Moon, className: 'bg-tile text-muted-foreground' },
}

export function MoodBadge({ mood }: { mood: Mood }) {
  const { label, icon: Icon, className } = MOODS[mood]
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', className)}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  )
}
