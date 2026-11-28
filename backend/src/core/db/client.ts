import { drizzle } from "drizzle-orm/mysql2";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import type { Pool } from "mysql2/promise";
import { METACONFIG } from "../metaconfig/index.js";
import * as schema from "./schema/index.js";

/**
 * Conexión a MySQL.
 *
 * Es perezosa a propósito: el servidor debe arrancar y servir
 * `GET /api/agents/tools` aunque la base todavía no esté levantada. El error de
 * conexión aparece en la primera query, no al importar el módulo.
 */
let pool: Pool | null = null;
let database: MySql2Database<typeof schema> | null = null;

export function getPool(): Pool {
    if (pool) {
        return pool;
    }

    pool = createPool({
        host: METACONFIG.db.host,
        port: METACONFIG.db.port,
        user: METACONFIG.db.user,
        password: METACONFIG.db.password,
        database: METACONFIG.db.name,
        connectionLimit: METACONFIG.db.connectionLimit,
        waitForConnections: true,
        queueLimit: 0,
        charset: "utf8mb4",
        /**
         * CRÍTICO: MySQL guarda `DATETIME` sin zona horaria. Sin `timezone: "Z"`,
         * mysql2 lo interpreta en la hora local del proceso y todas las fechas
         * se corren (en México, 6 horas).
         */
        timezone: "Z",
        /** Los `DECIMAL`/`BIGINT` llegan como number y no como string. */
        decimalNumbers: true,
    });

    /**
     * `timezone: "Z"` solo arregla la conversión en el cliente. La sesión de
     * MySQL sigue en la zona del servidor (`SYSTEM`), así que `NOW()` y
     * `CURRENT_TIMESTAMP` devolverían hora local y se guardarían corridas.
     * Fijando la sesión en UTC, el default de `created_at` también es correcto.
     */
    pool.on("connection", (connection) => {
        connection.query("SET time_zone = '+00:00'");
    });

    return pool;
}

export function getDb(): MySql2Database<typeof schema> {
    if (database) {
        return database;
    }

    database = drizzle(getPool(), {
        schema,
        mode: "default",
        logger: METACONFIG.db.logQueries,
    });

    return database;
}

/** Cierra el pool (llamar en SIGTERM/SIGINT y al final de los scripts). */
export async function closeDatabase(): Promise<void> {
    if (!pool) {
        return;
    }

    await pool.end();
    pool = null;
    database = null;
}
