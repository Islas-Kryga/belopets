import type { RowDataPacket } from "mysql2";
import { getPool } from "./client.js";
import { getDriverErrorCode } from "./errors.js";
import { METACONFIG } from "../metaconfig/index.js";

export interface DatabaseInfo {
    readonly ok: boolean;
    readonly database: string;
    readonly version: string | null;
    readonly error?: string;
}

/**
 * Ping a MySQL. Se usa en `GET /api/health` y en el arranque para fallar con un
 * mensaje claro en lugar de con un stack trace del driver.
 */
export async function pingDatabase(): Promise<boolean> {
    try {
        await getPool().query("SELECT 1");
        return true;
    } catch {
        return false;
    }
}

/** Datos de la conexión para el health check (nunca expone credenciales). */
export async function getDatabaseInfo(): Promise<DatabaseInfo> {
    try {
        const [rows] = await getPool().query<RowDataPacket[]>(
            "SELECT VERSION() AS version",
        );
        const version = rows[0]?.version;

        return {
            ok: true,
            database: METACONFIG.db.name,
            version: typeof version === "string" ? version : null,
        };
    } catch (error) {
        // `AggregateError` (IPv4 + IPv6) trae el mensaje vacío: se usa el código
        // del driver como respaldo para que el health diga algo útil.
        const message =
            error instanceof Error && error.message !== ""
                ? error.message
                : getDriverErrorCode(error) ?? "Error desconocido";

        return {
            ok: false,
            database: METACONFIG.db.name,
            version: null,
            error: message,
        };
    }
}
