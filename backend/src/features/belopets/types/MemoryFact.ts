/** Algo que Pulpi sabe de la persona, sacado de cómo usa la app. Se puede borrar. */
export interface MemoryFact {
    readonly id: string;
    readonly userId: string;
    readonly fact: string;
    /** De dónde salió: movimientos, suscripciones, reglas, pagos fijos. */
    readonly source: string;
    readonly createdAt: string;
}
