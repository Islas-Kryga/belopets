import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Antes de importar: sin Gemini, /rules/parse usa el respaldo por palabras clave.
process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";

const { parseRuleService } = await import("./services/parseRule.service.js");
const { simulateRuleService } = await import("./services/simulateRule.service.js");
const { getTodayService, daysToNextIncome } = await import("./services/getToday.service.js");
const { quoteConvertService } = await import("./services/quoteConvert.service.js");
const { walletConvertService } = await import("./services/walletConvert.service.js");
const { updateRulesService } = await import("./services/updateRules.service.js");
const { updatePetService } = await import("./services/updatePet.service.js");
const { listPermissionLogService } = await import("./services/listPermissionLog.service.js");
const { simulateIncomeService } = await import("./services/simulateIncome.service.js");
const { listProposalsService } = await import("./services/listProposals.service.js");
const { listDecisionsService } = await import("./services/listDecisions.service.js");
const { getBelopetsState } = await import("./state/belopetsStore.js");

/** Etapa 5 (P1): reglas en lenguaje natural, "hoy puedes gastar", mejor ruta y permisos. */

const user = "valeria";
const errorCode = async (fn: () => Promise<unknown>): Promise<string> => {
    try {
        await fn();
    } catch (error) {
        return (error as { code?: string }).code ?? "SIN_CODIGO";
    }
    return "NO_FALLO";
};
const bogota = (iso: string) => new Date(`${iso}T12:00:00-05:00`);

describe("Etapa 5 (P1)", () => {
    it("parse: entiende la regla sin LLM y no guarda nada", async () => {
        const before = getBelopetsState(user).rules;
        const r = await parseRuleService("Guarda el 15% de cada pago, pero nunca más de $200 al mes");
        assert.equal(r.source, "palabras-clave");
        assert.deepEqual(r.update, { petType: "taxie", rules: { percent: 15, maxPerMonth: 200 } });
        assert.ok(r.understood);
        assert.equal(getBelopetsState(user).rules, before);
    });

    it("parse: una frase que no es regla no devuelve regla", async () => {
        const r = await parseRuleService("hola, ¿cómo estás?");
        assert.deepEqual([r.understood, r.update], [null, null]);
    });

    it("hoy: días al próximo pago quincenal (hora de Bogotá)", () => {
        assert.equal(daysToNextIncome(bogota("2026-11-10")), 5);
        assert.equal(daysToNextIncome(bogota("2026-11-29")), 1);
        assert.equal(daysToNextIncome(bogota("2026-11-30")), 15);
    });

    it("hoy: libre menos los pagos que vencen antes del próximo pago, entre los días", async () => {
        const t = await getTodayService(user, bogota("2026-11-10"));
        const reserved = t.pendingBills.reduce((s, b) => s + b.amount, 0);
        assert.equal(t.daysToNextIncome, 5);
        assert.equal(t.canSpendToday, Math.round(((t.free - reserved) / 5) * 100) / 100);
        assert.ok(t.pendingBills.every((b) => b.dueInDays <= 5));
    });

    it("mejor ruta: compara dos rutas, elige la que entrega más y dice cuánto ahorras", async () => {
        const q = (await quoteConvertService(10))!;
        assert.ok(q.chosen.received > q.other.received);
        assert.equal(q.saved, Math.round((q.chosen.received - q.other.received) * 100) / 100);
        const tx = await walletConvertService(user, 10);
        assert.match(tx.note ?? "", new RegExp(q.chosen.received.toFixed(2).replace(".", "\\.")));
    });

    it("simular: Taxie sobre el último mes", async () => {
        const s = await simulateRuleService(user, "taxie");
        assert.equal(s.petType, "taxie");
        assert.ok(s.amount >= 0 && s.text.length > 0);
    });

    it("tope mensual de Taxie: separa solo lo que cabe y luego espera con su razón", async () => {
        // Al arrancar ya hay $75 de Taxie pendientes este mes; el tope de $80 deja $5.
        await updateRulesService(user, { petType: "taxie", rules: { maxPerMonth: 80 } });
        await simulateIncomeService(user);
        const taxie = (await listProposalsService(user)).filter((p) => p.petType === "taxie");
        assert.equal(taxie.at(-1)?.amount, 5);
        await simulateIncomeService(user);
        assert.equal((await listProposalsService(user)).filter((p) => p.petType === "taxie").length, taxie.length);
        const skipped = await listDecisionsService(user);
        assert.ok(skipped.some((d) => /Taxie esperó: este mes ya separaste \$80/.test(d.reason)));
    });

    it("permisos: una herramienta ajena se rechaza; quitar y volver a dar queda en el registro", async () => {
        assert.equal(await errorCode(() => updatePetService(user, "taxie", { tools: ["cancelar_suscripcion"] })), "PERMISSION_DENIED");
        assert.equal(await errorCode(() => updatePetService(user, "taxie", { dailyCap: 2000 })), "CAP_EXCEEDED");
        const full = getBelopetsState(user).pets.spike.tools;
        const without = full.filter((t) => t !== "cancelar_suscripcion");
        await updatePetService(user, "spike", { tools: without });
        await updatePetService(user, "spike", { tools: full });
        const log = await listPermissionLogService(user, "spike");
        assert.deepEqual(log.slice(0, 2).map((l) => [l.tool, l.action]), [
            ["cancelar_suscripcion", "granted"],
            ["cancelar_suscripcion", "revoked"],
        ]);
    });
});
