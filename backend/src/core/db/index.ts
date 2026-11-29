/**
 * API pública de la capa de datos.
 *
 * Regla: el resto de la aplicación importa **solo desde aquí**
 * (`.../core/db/index.js`), nunca desde `client.ts` o `schema/`. Así hay un
 * único lugar donde agregar instrumentación, métricas o cambiar el driver.
 */
export { closeDatabase, getDb, getPool } from "./client.js";
export { getDriverErrorCode, isDuplicateEntryError, isForeignKeyError } from "./errors.js";
export { getDatabaseInfo, pingDatabase } from "./health.js";
export type { DatabaseInfo } from "./health.js";
export { withTransaction } from "./transaction.js";
export type { Transaction } from "./transaction.js";

export * as schema from "./schema/index.js";
export type {
    AccountKind,
    AccountRow,
    NewAccountRow,
    NewTransactionRow,
    NewUserRow,
    NewUserSubagentRow,
    TransactionRow,
    TransactionStatus,
    TransactionType,
    UserRow,
    UserSubagentRow,
} from "./schema/index.js";
