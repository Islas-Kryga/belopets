import type { Movement } from '@/core/types'

export type GroupedMovement = { movement: Movement; count: number }

/**
 * Agrupa movimientos idénticos del mismo día (mismo título, monto, dirección
 * y estado): simular el mismo pago varias veces dejaba la misma línea
 * repetida en Historial, y no siempre quedaban seguidas — entre medias caen
 * otros movimientos (p. ej. "Separar $75"), así que agrupar solo seguidos no
 * juntaba el pago $500. Se muestra una sola vez, con cuántas veces se
 * repitió ese día. No borra nada: los movimientos siguen existiendo, solo se
 * ven juntos. La fila conserva el movimiento más reciente del grupo.
 */
export function groupMovements(items: Movement[]): GroupedMovement[] {
  const out: GroupedMovement[] = []
  for (const m of items) {
    const day = m.createdAt.slice(0, 10)
    const found = out.find(
      (g) =>
        g.movement.createdAt.slice(0, 10) === day &&
        g.movement.title === m.title &&
        g.movement.amount === m.amount &&
        g.movement.direction === m.direction &&
        g.movement.status === m.status,
    )
    if (found) found.count += 1
    else out.push({ movement: m, count: 1 })
  }
  return out
}
