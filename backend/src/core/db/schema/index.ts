/**
 * Barril del schema.
 *
 * Este archivo es el punto único que consumen:
 *  - `drizzle.config.ts` (para generar migraciones)
 *  - `core/db/client.ts` (para las queries relacionales)
 *
 * Al agregar una tabla: créala en `./<nombre>.ts` y expórtala aquí.
 */
export { userSubagents } from "./userSubagents.js";
export type { NewUserSubagentRow, UserSubagentRow } from "./userSubagents.js";
