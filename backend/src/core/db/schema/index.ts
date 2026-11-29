/**
 * Barril del schema.
 *
 * Este archivo es el punto único que consumen:
 *  - `drizzle.config.ts` (para generar migraciones)
 *  - `core/db/client.ts` (para las queries relacionales)
 *
 * Al agregar una tabla: créala en `./<nombre>.ts` y expórtala aquí.
 */
export { accounts, ACCOUNT_KINDS } from "./accounts.js";
export type { AccountKind, AccountRow, NewAccountRow } from "./accounts.js";

export { transactions, TRANSACTION_STATUSES, TRANSACTION_TYPES } from "./transactions.js";
export type {
    NewTransactionRow,
    TransactionRow,
    TransactionStatus,
    TransactionType,
} from "./transactions.js";

export { userSubagents } from "./userSubagents.js";
export type { NewUserSubagentRow, UserSubagentRow } from "./userSubagents.js";

export { users } from "./users.js";
export type { NewUserRow, UserRow } from "./users.js";
