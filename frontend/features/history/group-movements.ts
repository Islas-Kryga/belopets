import type { Movement } from '@/core/types'

export type GroupedMovement = { movement: Movement; count: number }

/**
 * Agrupa movimientos idénticos seguidos (mismo título, monto, dirección y
 * estado, el mismo día): simular el mismo pago varias veces dejaba la misma
 * línea repetida en Historial. Se muestra una sola vez, con cuántas veces se
 * repitió. No borra nada: los movimientos siguen existiendo, solo se ven
 * juntos.
 */
export function groupConsecutiveMovements(items: Movement[]): GroupedMovement[] {
  const out: GroupedMovement[] = []
  for (const m of items) {
    const last = out[out.length - 1]
    const sameDay = last !== undefined && last.movement.createdAt.slice(0, 10) === m.createdAt.slice(0, 10)
    if (
      last !== undefined &&
      sameDay &&
      last.movement.title === m.title &&
      last.movement.amount === m.amount &&
      last.movement.direction === m.direction &&
      last.movement.status === m.status
    ) {
      last.count += 1
    } else {
      out.push({ movement: m, count: 1 })
    }
  }
  return out
}
