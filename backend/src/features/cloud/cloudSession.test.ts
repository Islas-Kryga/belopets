import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.PERSISTENCE = "memory";

const { exportSnapshot, hydrate } = await import("./cloudSession.js");
const { accountsRepository } = await import("../accounts/index.js");
const { getBelopetsState } = await import("../belopets/state/belopetsStore.js");

/** Cuenta nueva con dinero virtual y vuelta completa por JSON (lo que guarda Supabase). */
const user = { id: "0b6c1a52-7a43-4c4e-9a51-3f1f2c9d0e11", email: "ana@ejemplo.com", user_metadata: { name: "Ana" } };

describe("Cuentas en Supabase", () => {
    it("una cuenta nueva arranca con las cajitas virtuales de la demo", async () => {
        hydrate(user, null);
        const accounts = await accountsRepository.findByUserId(user.id);
        assert.equal(accounts.length, 4);
        assert.equal(accounts.find((a) => a.kind === "debito")?.balance, 500);
        assert.equal(getBelopetsState(user.id).displayName, "Ana");
        assert.equal(getBelopetsState(user.id).proposals.length, 0);
    });

    it("lo guardado vuelve igual, aunque la memoria haya cambiado", async () => {
        const saved = JSON.parse(JSON.stringify(exportSnapshot(user.id)));
        const debito = (await accountsRepository.findByUserId(user.id)).find((a) => a.kind === "debito")!;
        await accountsRepository.applyDeltas(user.id, [{ accountId: debito.id, delta: -200 }]);
        getBelopetsState(user.id).paused = true;

        hydrate(user, saved);
        const restored = (await accountsRepository.findByUserId(user.id)).find((a) => a.kind === "debito");
        assert.equal(restored?.balance, 500);
        assert.ok(restored?.createdAt instanceof Date);
        assert.equal(getBelopetsState(user.id).paused, false);
    });
});
