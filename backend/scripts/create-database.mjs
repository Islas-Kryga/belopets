#!/usr/bin/env node
/**
 * Crea la base de datos si no existe.
 *
 * `drizzle-kit` no crea la base, solo las tablas. Este script se conecta sin
 * `database` y ejecuta `CREATE DATABASE IF NOT EXISTS`.
 *
 *   npm run db:create
 */
import "dotenv/config";
import { createConnection } from "mysql2/promise";

const name = (process.env.DB_NAME ?? "hackaton").trim();

// El nombre se interpola en DDL (no admite placeholders), así que se valida.
if (!/^[A-Za-z0-9_]+$/.test(name)) {
  console.error(`✖ DB_NAME inválido: "${name}". Solo letras, números y guion bajo.`);
  process.exit(1);
}

const connection = await createConnection({
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? "3306"),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
});

try {
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
  );
  console.log(`✔ Base de datos "${name}" lista (utf8mb4)`);
} catch (error) {
  console.error("✖ No se pudo crear la base:", error.message);
  process.exitCode = 1;
} finally {
  await connection.end();
}
