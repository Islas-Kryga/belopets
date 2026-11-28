import "dotenv/config";
import { defineConfig } from "drizzle-kit";

/**
 * Configuración de drizzle-kit (generación de migraciones y studio).
 *
 * Vive en la raíz porque drizzle-kit lo busca desde el cwd del proceso.
 * `drizzle/` (el SQL generado) también va en la raíz: si estuviera dentro de
 * `src/`, `tsc` lo compilaría a `dist/`.
 */
export default defineConfig({
    dialect: "mysql",
    schema: "./src/core/db/schema/index.ts",
    out: "./drizzle",
    dbCredentials: {
        host: process.env.DB_HOST ?? "localhost",
        port: Number(process.env.DB_PORT ?? "3306"),
        user: process.env.DB_USER ?? "root",
        password: process.env.DB_PASSWORD ?? "",
        database: process.env.DB_NAME ?? "hackaton",
    },
    verbose: true,
    /** Sin confirmaciones interactivas: `push` aplica directo. */
    strict: false,
});
