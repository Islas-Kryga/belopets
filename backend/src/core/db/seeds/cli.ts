import { closeDatabase } from "../client.js";
import { seed } from "./index.js";

/**
 * CLI del seed.
 *
 *   npm run db:seed                    (tsx, en desarrollo)
 *   node dist/core/db/seeds/cli.js     (después de `npm run build`)
 */
async function main(): Promise<void> {
    const result = await seed();

    console.info(
        `✔ Seed completado: ${result.users} usuario(s), ${result.accounts} cuenta(s), ` +
            `${result.transactions} movimiento(s), ${result.subagents} subagente(s) insertados; ` +
            `${result.skipped} subagente(s) ya existían`,
    );
}

main()
    .catch((error: unknown) => {
        console.error("✖ Seed falló:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await closeDatabase();
    });
