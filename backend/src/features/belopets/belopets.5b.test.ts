import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Antes de importar: sin Gemini, el debate sale de las plantillas.
process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";

const { quincenaOf, quincenaEnd, computeStreak } = await import("./engine/streak.js");
const { getStreakService } = await import("./services/getStreak.service.js");
const { listAchievementsService } = await import("./services/listAchievements.service.js");
const { getMonthlyReportService, validDebate } = await import("./services/getMonthlyReport.service.js");
const { listProposalsService } = await import("./services/listProposals.service.js");
const { approveProposalService } = await import("./services/approveProposal.service.js");
const { setPauseAllService } = await import("./services/setPauseAll.service.js");
const { updateRulesService } = await import("./services/updateRules.service.js");
const { simulateIncomeService } = await import("./services/simulateIncome.service.js");

/** Etapa 5b, bloque 1: racha, logros, reporte mensual y fondo de emergencia. */

const user = "valeria";
const at = (iso: string) => new Date(`${iso}T12:00:00-05:00`);
const unlocked = async (id: string) => (await listAchievementsService(user)).find((a) => a.id === id)?.unlocked;

describe("Etapa 5b · bloque 1", () => {
    it("quincenas: 1–15 y 16–fin de mes, seguidas aunque cambie el mes", () => {
        assert.equal(quincenaOf(at("2026-11-16")) - quincenaOf(at("2026-11-15")), 1);
        assert.equal(quincenaOf(at("2026-12-01")) - quincenaOf(at("2026-11-30")), 1);
        assert.equal(quincenaEnd(quincenaOf(at("2026-11-20"))).toISOString(), "2026-12-01T04:59:59.000Z");
    });

    it("racha: cuenta quincenas seguidas; la actual suma solo si ya se cumplió", () => {
        const now = at("2026-11-20");
        const cur = quincenaOf(now);
        const past = computeStreak(new Set([cur - 1, cur - 2, cur - 3]), now);
        assert.deepEqual([past.current, past.doneThisQuincena, past.nextDeadline], [3, false, "2026-12-01T04:59:59.000Z"]);
        const done = computeStreak(new Set([cur, cur - 1, cur - 2, cur - 3]), now);
        assert.deepEqual([done.current, done.nextDeadline], [4, "2026-12-16T04:59:59.000Z"]);
        const gap = computeStreak(new Set([cur - 1, cur - 3, cur - 4]), now);
        assert.deepEqual([gap.current, gap.best], [1, 2]);
    });

    it("aprobar a Taxie sube la racha, desbloquea la insignia de impuestos y entra al reporte", async () => {
        assert.equal((await getStreakService(user)).current, 3);
        assert.equal(await unlocked("tres-quincenas-impuestos"), false);
        const taxie = (await listProposalsService(user)).find((p) => p.petType === "taxie")!;
        await approveProposalService(user, taxie.id);
        const streak = await getStreakService(user);
        assert.deepEqual([streak.current, streak.doneThisQuincena, streak.xp], [4, true, 200]);
        assert.equal(await unlocked("tres-quincenas-impuestos"), true);
        const report = await getMonthlyReportService(user);
        assert.equal(report.totals.taxesSaved, 75);
        assert.equal(report.source, "plantilla");
        assert.ok(report.debate.length >= 2 && report.debate.length <= 6);
        assert.match(report.debate[0]!.line, /\$75/);
    });

    it("logros: al menos 5; pausar desbloquea 'Pausaste a tiempo'", async () => {
        assert.ok((await listAchievementsService(user)).length >= 5);
        assert.equal(await unlocked("pausaste-a-tiempo"), false);
        await setPauseAllService(user, true);
        await setPauseAllService(user, false);
        assert.equal(await unlocked("pausaste-a-tiempo"), true);
    });

    it("debate del LLM: se descarta si escribe una cifra que no calculamos", () => {
        const allowed = new Set(["$75", "15%"]);
        const ok = { lines: [{ petType: "taxie", line: "Separé $75, tu 15%." }, { petType: "spike", line: "Todo en orden." }] };
        assert.equal(validDebate(ok, allowed)?.length, 2);
        const invented = { lines: [{ petType: "taxie", line: "Separé $999." }, { petType: "spike", line: "Todo en orden." }] };
        assert.equal(validDebate(invented, allowed), null);
        assert.equal(validDebate({ lines: [{ petType: "auditor", line: "x" }, { petType: "spike", line: "y" }] }, allowed), null);
    });

    it("fondo de emergencia: la meta se cambia y Piggie lo llena antes de rendimiento", async () => {
        assert.equal(await unlocked("fondo-completo"), true);
        await updateRulesService(user, { petType: "piggie", rules: { emergencyGoal: 500 } });
        assert.equal(await unlocked("fondo-completo"), false);
        await simulateIncomeService(user);
        const emergency = (await listProposalsService(user)).filter((p) => p.rule === "EMERGENCY_FIRST" && p.status === "pending");
        assert.ok(emergency.length > 0);
        assert.match(emergency[0]!.explanation, /\$500/);
    });
});
