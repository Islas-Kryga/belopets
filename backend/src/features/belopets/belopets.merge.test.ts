import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";

const { updateSettingsSchema } = await import("./dto/belopets.request.dto.js");
const { updateSettingsService } = await import("./services/updateSettings.service.js");
const { getReferralService } = await import("./services/referral.service.js");

/** Integración con main: avisos nuevos en Configuración y referidos, sin tocar los candados. */
const user = "valeria-merge";

describe("Merge de main", () => {
    it("guarda las preferencias de avisos", async () => {
        const s = await updateSettingsService(user, updateSettingsSchema.parse({ whatsappReports: false, fxAlertEnabled: true, fxAlertThreshold: 17 }));
        assert.deepEqual([s.whatsappReports, s.fxAlertEnabled, s.fxAlertThreshold], [false, true, 17]);
    });

    it("los topes y la aprobación no se cambian desde /settings", async () => {
        const body = updateSettingsSchema.parse({ maxPerDay: 5000, maxPerMove: 1000, name: "Vale" });
        const s = await updateSettingsService(user, body);
        assert.deepEqual([s.maxPerDay, s.maxPerMove, s.requireApproval], [1000, 500, true]);
        await assert.rejects(updateSettingsService(user, { requireApproval: false }));
        assert.throws(() => updateSettingsSchema.parse({ fxAlertThreshold: 50 }));
    });

    it("referidos: simulado y del usuario", () => {
        const r = getReferralService(user);
        assert.equal(r.code, `$${user}`);
        assert.equal(r.missions.length, 3);
    });
});
