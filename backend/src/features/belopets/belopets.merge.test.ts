import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";

const { updateSettingsSchema } = await import("./dto/belopets.request.dto.js");
const { updateSettingsService } = await import("./services/updateSettings.service.js");
const { getReferralService } = await import("./services/referral.service.js");
const { simulateIncomeService } = await import("./services/simulateIncome.service.js");
const { getBelopetsState } = await import("./state/belopetsStore.js");
const { hydrate } = await import("../cloud/cloudSession.js");
const { incomeMessage, sendWhatsApp } = await import("../whatsapp/whatsapp.js");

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

    it("depósito automático: solo lo que encendiste se aplica, y en pausa nada", async () => {
        // Cuentas nuevas con dinero virtual (como las de Supabase), sin propuestas previas.
        const auto = "1a2b3c4d-0000-4000-8000-000000000001";
        const paused = "1a2b3c4d-0000-4000-8000-000000000002";
        hydrate({ id: auto }, null);
        hydrate({ id: paused }, null);
        await updateSettingsService(auto, { autoDepositImpuestos: true });
        await simulateIncomeService(auto);
        const props = getBelopetsState(auto).proposals;
        const tax = props.find((p) => p.effect.kind === "move" && p.effect.to === "impuestos");
        assert.equal(tax?.status, "approved");
        assert.ok(props.filter((p) => p.status === "pending").every((p) => !(p.effect.kind === "move" && p.effect.to === "impuestos")));

        await updateSettingsService(paused, { autoDepositImpuestos: true });
        getBelopetsState(paused).paused = true;
        await simulateIncomeService(paused);
        assert.equal(getBelopetsState(paused).proposals.some((p) => p.status === "approved"), false);
    });

    it("WhatsApp: número validado, mensaje solo informa y sin claves no se manda", async () => {
        assert.throws(() => updateSettingsSchema.parse({ whatsappPhone: "3001234567" }));
        const s = await updateSettingsService(user, updateSettingsSchema.parse({ whatsappPhone: "+573001234567" }));
        assert.equal(s.whatsappPhone, "+573001234567");
        const text = incomeMessage(500, 2, 1);
        assert.match(text, /\$500/);
        assert.match(text, /Nada se mueve sin ti/);
        assert.equal(await sendWhatsApp("+573001234567", text), false);
    });

    it("referidos: simulado y del usuario", () => {
        const r = getReferralService(user);
        assert.equal(r.code, `$${user}`);
        assert.equal(r.missions.length, 3);
    });
});
