import type { Metadata } from 'next'
import { BorradorShell } from '@/features/borrador/shell'

export const metadata: Metadata = { title: 'Borrador de UX · Belopets', robots: { index: false } }

export default function BorradorLayout({ children }: { children: React.ReactNode }) {
  return <BorradorShell>{children}</BorradorShell>
}
