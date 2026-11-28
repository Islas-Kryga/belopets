/**
 * Errores del driver de MySQL.
 *
 * MySQL no devuelve códigos SQLSTATE útiles por sí solo, pero `mysql2` adjunta
 * el `code` del error del servidor (por ejemplo `ER_DUP_ENTRY`). Normalizarlo
 * aquí evita que las capas de negocio comparen strings del driver.
 */

interface DriverError {
    readonly code?: unknown;
    readonly errno?: unknown;
    readonly sqlMessage?: unknown;
    readonly errors?: unknown;
    readonly cause?: unknown;
    readonly message?: unknown;
}

function asDriverError(error: unknown): DriverError | null {
    if (typeof error !== "object" || error === null) {
        return null;
    }

    return error as DriverError;
}

/**
 * Recolecta los códigos del error, sus `errors[]` anidados y su `cause`.
 *
 * Hacen falta los tres porque hay dos envoltorios en el camino:
 *  - Drizzle envuelve el fallo del driver en `DrizzleQueryError`, con el
 *    original en `cause`;
 *  - cuando un host resuelve a IPv6 e IPv4, Node agrupa los fallos de conexión
 *    en un `AggregateError` **sin `code` en el nivel superior**: el
 *    `ECONNREFUSED` viaja en `errors[]`.
 */
function collectCodes(
    error: unknown,
    depth = 0,
    seen = new Set<object>(),
): string[] {
    if (depth > 5) {
        return [];
    }

    const driverError = asDriverError(error);

    if (!driverError || seen.has(driverError)) {
        return [];
    }

    seen.add(driverError);

    const codes: string[] = [];

    if (typeof driverError.code === "string") {
        codes.push(driverError.code);
    }

    if (Array.isArray(driverError.errors)) {
        for (const nested of driverError.errors) {
            codes.push(...collectCodes(nested, depth + 1, seen));
        }
    }

    if (driverError.cause !== undefined) {
        codes.push(...collectCodes(driverError.cause, depth + 1, seen));
    }

    return codes;
}

/** Código del error del servidor, por ejemplo `ER_DUP_ENTRY`. */
export function getDriverErrorCode(error: unknown): string | null {
    return collectCodes(error)[0] ?? null;
}

/**
 * `true` si el error es una violación de llave única
 * (MySQL 1062 / `ER_DUP_ENTRY`).
 */
export function isDuplicateEntryError(error: unknown): boolean {
    const code = getDriverErrorCode(error);

    if (code === "ER_DUP_ENTRY") {
        return true;
    }

    const driverError = asDriverError(error);

    return driverError?.errno === 1062;
}

/** `true` si el error es una llave foránea inválida (MySQL 1452). */
export function isForeignKeyError(error: unknown): boolean {
    return getDriverErrorCode(error) === "ER_NO_REFERENCED_ROW_2";
}

/**
 * Códigos que significan "la base no está disponible" (infraestructura), no un
 * bug del código. Se traducen a `503`, no a `500`.
 */
const UNAVAILABLE_CODES: ReadonlySet<string> = new Set([
    // Conexión a nivel de red
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "EHOSTUNREACH",
    "ENOTFOUND",
    "PROTOCOL_CONNECTION_LOST",
    "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
    // Servidor arriba pero sin cupo / mal configurado
    "ER_CON_COUNT_ERROR",
    "ER_ACCESS_DENIED_ERROR",
    "ER_BAD_DB_ERROR",
    // Migraciones sin correr
    "ER_NO_SUCH_TABLE",
]);

/**
 * `true` si el fallo es de infraestructura: MySQL caído, sin cupo de
 * conexiones, base inexistente o tabla sin migrar.
 */
export function isDatabaseUnavailableError(error: unknown): boolean {
    return collectCodes(error).some((code) => UNAVAILABLE_CODES.has(code));
}
