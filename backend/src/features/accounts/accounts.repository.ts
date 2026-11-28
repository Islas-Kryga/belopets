import type { CreateAccountInput, Account } from "./account.types.js";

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
}
