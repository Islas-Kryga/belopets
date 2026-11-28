/**
 * Último resultado de una acción que requirió aprobación.
 *
 * Los subagentes corren en un subgrafo aislado: sus mensajes de tool **no**
 * llegan al grafo padre, solo el texto final de la `task`. Por eso el
 * comprobante se guarda aquí, que es un canal directo entre la tool y el
 * servicio que reanuda la conversación.
 *
 * Es un `Map` en memoria, igual que el registro de aprobaciones: vive lo que
 * vive el proceso.
 */
const lastByUser = new Map<string, unknown>();

/** Guarda el comprobante de la última acción ejecutada por el usuario. */
export function recordExecution(userId: string, receipt: unknown): void {
    lastByUser.set(userId, receipt);
}

/** Devuelve y limpia el comprobante pendiente del usuario. */
export function takeLastExecution(userId: string): unknown {
    const receipt = lastByUser.get(userId) ?? null;
    lastByUser.delete(userId);

    return receipt;
}
