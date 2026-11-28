import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

/** belo-style uppercase label: "DISPONIBLE", "RESERVADO", "QUÉ HACE". */
export function Overline({ className, children, as: Tag = 'p' }: { className?: string; children: React.ReactNode; as?: 'p' | 'h3' | 'span' }) {
  return <Tag className={cn('text-overline', className)}>{children}</Tag>
}

/** Page header: big title + one-line subtitle, with an optional action on the right. */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-page-title text-balance">{title}</h1>
        {subtitle ? <p className="mt-2 text-muted-foreground">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  )
}

/** Section title with an optional mint "Ver más >" link, like belo's "Atajos  Ver más >". */
export function SectionHeader({
  id,
  title,
  action,
  aside,
}: {
  id?: string
  title: string
  action?: { href: string; label: string }
  aside?: React.ReactNode
}) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-section">
        {title}
      </h2>
      {action ? (
        <Link href={action.href} className="inline-flex items-center text-sm font-medium text-primary hover:underline">
          {action.label}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        aside
      )}
    </div>
  )
}

/** Dashed empty placeholder. */
export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{children}</p>
  )
}
