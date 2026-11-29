import type { CreateAccountInput, Account } from "../types/index.js";

/**
 * Contrato de persistencia de `accounts`.
 *
 * Regla de aislamiento: `findById` **exige** `userId`. No existe la variante sin
 * usuario, para que sea imposible leer una cuenta ajena por error.
 */
export interface AccountsRepository {
    findByUserId(userId: string): Promise<Account[]>;

    /** Devuelve `null` si no existe **o no pertenece** al usuario. */
    findById(id: string, userId: string): Promise<Account | null>;

    create(input: CreateAccountInput): Promise<Account>;

    /**
     * Suma cada `delta` al saldo de su cuenta, todo o nada.
     *
     * Devuelve `false` (sin cambiar nada) si alguna cuenta no es del usuario o
     * quedaría en negativo. Un movimiento entre cajitas son dos deltas.
     */
    applyDeltas(userId: string, deltas: readonly AccountDelta[]): Promise<boolean>;
}

export interface AccountDelta {
    readonly accountId: string;
    readonly delta: number;
}
