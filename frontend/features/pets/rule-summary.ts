import { formatUSDShort } from '@/core/format'
import type { RuleSet, WorkerPetType } from '@/core/types'

/** One readable line with the active rule of a pet, e.g. "15% de cada pago a impuestos". Null when the pet has no rules (Pulpi). */
export function ruleSummary(type: WorkerPetType, rules: RuleSet | undefined): string | null {
  if (type === 'pulpi') return null
  if (!rules) return '…'
  if (type === 'taxie') return `${rules.taxie.percent}% de cada pago a impuestos`
  if (type === 'piggie')
    return `Deja ${formatUSDShort(rules.piggie.minFree)} libres y mueve hasta ${formatUSDShort(rules.piggie.maxToYield)} a rendimiento`
  const watches = [
    rules.spike.duplicates && 'cobros duplicados',
    rules.spike.unused && 'suscripciones sin uso',
    rules.spike.unusual && 'gastos raros',
  ].filter(Boolean)
  return watches.length ? `Avisa de ${watches.join(', ')}` : 'Sin vigilancias activas'
}

export const MODE_LABELS = { cauteloso: 'Cauteloso', equilibrado: 'Equilibrado', intenso: 'Intenso' } as const
