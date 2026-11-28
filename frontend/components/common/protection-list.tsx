import { HandCoins, MessageSquareText, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

const RULES = [
  { icon: ShieldCheck, title: 'Reglas claras', text: 'Tú decides qué puede hacer cada pet y con qué tope.' },
  { icon: HandCoins, title: 'Nada se mueve sin tu sí', text: 'Ningún peso se mueve hasta que tocas Aprobar.' },
  {
    icon: MessageSquareText,
    title: 'Explicación simple',
    text: 'Cada movimiento dice qué pasó, qué regla se activó y tu saldo antes y después.',
  },
]

export function ProtectionList({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <ul className={cn('flex flex-col', compact ? 'gap-2.5' : 'gap-4', className)}>
      {RULES.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex items-start gap-3">
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary',
              compact ? 'size-7' : 'size-10 rounded-2xl',
            )}
          >
            <Icon className={compact ? 'size-3.5' : 'size-5'} aria-hidden />
          </span>
          <div>
            <p className={cn('font-semibold', compact ? 'text-xs' : 'text-sm')}>{title}</p>
            {compact ? null : <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}
