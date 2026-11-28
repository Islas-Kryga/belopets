import type { AccountKind } from "../../core/db/index.js";

/**
 * Cuenta (o cajita) de un usuario.
 *
 * `balance` es `number` en el dominio: MySQL lo guarda como `decimal(14,2)` y el
 * repositorio hace la conversión, para que nadie arrastre strings por la app.
 */
export interface Account {
    readonly id: string;
    readonly userId: string;
    readonly kind: AccountKind;
    readonly alias: string;
    readonly currency: string;
    readonly balance: number;
    readonly isActive: boolean;
    readonly createdAt: Date;
}

export interface CreateAccountInput {
    readonly userId: string;
    readonly kind: AccountKind;
    readonly alias: string;
    readonly currency: string;
    readonly balance: number;
}
