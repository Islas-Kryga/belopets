import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.PERSISTENCE = "memory";

const { getMissionsService } = await import("./services/missions.service.js");
const { createCustomPetService } = await import("./services/createCustomPet.service.js");

/** Crear tu propio Belopet es una misión: la primera te guía, la segunda premia el tope. */

const now = new Date();
/** Un ícono de emoji como data URL, igual que lo arma el diálogo de crear. */
const emojiIcon = (emoji: string) =>
    `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="56" font-size="80" text-anchor="middle" dominant-baseline="middle">${emoji}</text></svg>`,
    )}`;

describe("Misiones de Belopets propios", () => {
    it("crear tu primer Belopet completa las dos misiones y suma 70 XP", async () => {
        const user = "orion-misiones";
        const before = await getMissionsService(user, now);
        assert.equal(before.missions.find((x) => x.id === "primer-belopet")?.done, false);
        assert.equal(before.missions.find((x) => x.id === "belopet-dinero")?.done, false);

        const pet = await createCustomPetService(user, {
            name: "Paloma",
            job: "Paga mis servicios a tiempo",
            icon: emojiIcon("🕊️"),
            tools: ["pagar_servicio"],
            maxPerMove: 100,
            mode: "equilibrado",
        });
        assert.equal(pet.name, "Paloma");

        const after = await getMissionsService(user, now);
        assert.equal(after.missions.find((x) => x.id === "primer-belopet")?.done, true);
        assert.equal(after.missions.find((x) => x.id === "belopet-dinero")?.done, true);
        assert.equal(after.xp.missions - before.xp.missions, 70);
    });

    it("un Belopet solo de lectura completa la primera, no la de dinero", async () => {
        const user = "orion-misiones-lectura";
        await createCustomPetService(user, {
            name: "Mirón",
            job: "",
            icon: emojiIcon("🤖"),
            tools: ["leer_saldo"],
            maxPerMove: 0,
            mode: "cauteloso",
        });
        const m = await getMissionsService(user, now);
        assert.equal(m.missions.find((x) => x.id === "primer-belopet")?.done, true);
        assert.equal(m.missions.find((x) => x.id === "belopet-dinero")?.done, false);
    });
});
