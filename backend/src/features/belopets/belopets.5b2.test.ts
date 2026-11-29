import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";

const { listProposalsService } = await import("./services/listProposals.service.js");
const { approveProposalService } = await import("./services/approveProposal.service.js");
const { undoProposalService } = await import("./services/undoProposal.service.js");
const { ensureFxBudgetProposal } = await import("./services/ensureFxBudget.service.js");
const { getFxService } = await import("./services/getFx.service.js");
const { listMemoryService, forgetMemoryService } = await import("./services/memory.service.js");
const { listRecommendationsService } = await import("./services/listRecommendations.service.js");
const { listNotificationsService, markNotificationReadService } = await import("./services/notifications.service.js");
const { getWeeklyReportService } = await import("./services/getMonthlyReport.service.js");
const { updateRulesService } = await import("./services/updateRules.service.js");
const { balancesOf, loadBoxAccounts } = await import("./services/loadBoxAccounts.service.js");
const { getBelopetsState } = await import("./state/belopetsStore.js");
const { voiceTurnService } = await import("../voice/services/voiceTurn.service.js");

/** Etapa 5b, bloque 2: conversión proactiva, /fx, memoria, recomendaciones, avisos y coach semanal. */

const user = "valeria";
const fxProposal = async () => (await listProposalsService(user)).find((p) => p.rule === "FX_BUDGET");
const errorCode = async (fn: () => Promise<unknown>): Promise<string> => {
    try {
        await fn();
    } catch (error) {
        return (error as { code?: string }).code ?? "SIN_CODIGO";
    }
    return "SIN_ERROR";
};

describe("Etapa 5b · bloque 2", () => {
    it("conversión proactiva: Spike propone SOLO lo que falta en pesos, pasa por el Auditor y se deshace", async () => {
        const p = await fxProposal();
        assert.ok(p);
        // Faltan 900 - 400 = 500 MXN; por USDC → USD → MXN rinden ≈ 18.2585 cada uno.
        assert.deepEqual([p.petType, p.amount, p.auditorBlocked, p.status], ["spike", 27.39, null, "pending"]);
        assert.match(p.explanation, /Tasa simulada/);
        assert.equal((await listProposalsService(user)).filter((x) => x.rule === "FX_BUDGET").length, 1, "no se duplica");

        const free = balancesOf(await loadBoxAccounts(user)).disponible;
        await approveProposalService(user, p.id);
        const state = getBelopetsState(user);
        assert.ok(state.localBalance >= 900, `pesos después: ${state.localBalance}`);
        assert.equal(balancesOf(await loadBoxAccounts(user)).disponible, Math.round((free - 27.39) * 100) / 100);
        assert.equal((await listProposalsService(user)).filter((x) => x.rule === "FX_BUDGET" && x.status === "pending").length, 0);

        await undoProposalService(user, p.id);
        assert.equal(getBelopetsState(user).localBalance, 400);
        assert.equal(balancesOf(await loadBoxAccounts(user)).disponible, free);
    });

    it("en pausa nadie propone convertir", async () => {
        const state = { ...getBelopetsState(user), paused: true, proposals: [] };
        await ensureFxBudgetProposal(state, 500);
        assert.equal(state.proposals.length, 0);
    });

    it("/fx: tasa de hoy contra el promedio de 7 días, simulada; más de 1% mejor avisa con 'Ver propuesta'", async () => {
        const fx = await getFxService();
        assert.equal(fx.history.length, 7);
        assert.equal(fx.source, "simulado");
        assert.ok(fx.diffPercent > 1 && fx.better);
        const notes = await listNotificationsService(user);
        const alert = notes.find((n) => n.id.startsWith("fx-"));
        assert.equal(alert?.cta.label, "Ver propuesta");
        assert.ok(notes.every((n) => n.cta.label && n.cta.href.startsWith("/")), "todo aviso tiene botón");
        const read = await markNotificationReadService(user, notes[0]!.id);
        assert.equal(read.find((n) => n.id === notes[0]!.id)?.read, true);
    });

    it("memoria: sale del uso, se actualiza y lo que se borra no vuelve", async () => {
        await updateRulesService(user, { petType: "piggie", rules: { mode: "cauteloso" } });
        const facts = await listMemoryService(user);
        assert.ok(facts.some((m) => m.fact === "Prefieres que Piggie vaya en modo cauteloso."));
        assert.ok(facts.some((m) => /Cobras de .*Estudio Nube/.test(m.fact)));
        assert.ok(facts.every((m) => m.userId === user && m.source && m.createdAt));

        const voice = await voiceTurnService(user, { text: "¿Qué sabes de mí?" });
        assert.equal(voice.intent, "memoria");
        assert.match(voice.replyText, /Esto sé de ti/);

        await forgetMemoryService(user, "mem-modo");
        assert.equal((await listMemoryService(user)).some((m) => m.id === "mem-modo"), false);
        assert.equal(await errorCode(() => forgetMemoryService(user, "mem-modo")), "NOT_FOUND");
    });

    it("recomendaciones: máximo 3, de datos reales y cada una con su acción", async () => {
        const recs = await listRecommendationsService(user);
        assert.ok(recs.length > 0 && recs.length <= 3);
        assert.ok(recs.some((r) => r.title.includes("Cine en casa")));
        assert.ok(recs.every((r) => r.cta.label && r.cta.href));
    });

    it("coach semanal: reporte de 7 días con 3 recomendaciones", async () => {
        const week = await getWeeklyReportService(user);
        assert.match(week.period, /^semana del /);
        assert.equal(week.source, "plantilla");
        assert.ok(week.recommendations.length <= 3 && week.recommendations.length > 0);
        assert.ok(week.totals.in > 0);
        assert.match(week.debate[0]!.line, /^Esta semana/);
    });
});
