import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";

const { getMissionsService, recordHabit } = await import("./services/missions.service.js");
const { listMoodsService } = await import("./services/moods.service.js");
const { getRankingService } = await import("./services/ranking.service.js");
const { listProposalsService } = await import("./services/listProposals.service.js");
const { approveProposalService } = await import("./services/approveProposal.service.js");
const { rejectProposalService } = await import("./services/rejectProposal.service.js");
const { setPauseAllService } = await import("./services/setPauseAll.service.js");
const { dayOf } = await import("./engine/auditor.js");

/** Etapa 5b, bloque 3: XP y misiones por hábitos, reto diario, ánimo de los pets y ranking demo. */

const user = "valeria";
const now = new Date();
const moodOf = async (pet: string) => (await listMoodsService(user, now)).find((m) => m.petType === pet)!;

describe("Etapa 5b · bloque 3", () => {
    it("XP inicial: racha + misión del fondo; el reto del día aún no", async () => {
        const m = await getMissionsService(user, now);
        assert.equal(m.xp.streak, 150);
        assert.equal(m.missions.find((x) => x.id === "fondo")?.done, true);
        assert.deepEqual([m.xp.total, m.xp.level, m.xp.nextLevelAt, m.daily.done], [190, 1, 200, false]);
        assert.ok(m.missions.every((x) => x.cta.href.startsWith("/")));
    });

    it("cumplir el reto del día suma 10 XP una sola vez", async () => {
        const before = await getMissionsService(user, now);
        const habit = { "Decide una propuesta": "decidir", "Revisa un aviso": "avisos", "Lee tu coach de la semana": "coach", "Revisa lo que Pulpi sabe de ti": "memoria" }[before.daily.title] as "decidir";
        recordHabit(user, habit, now);
        recordHabit(user, habit, now);
        const after = await getMissionsService(user, now);
        assert.equal(after.daily.done, true);
        assert.equal(after.xp.daily, 10);
        assert.equal((await getMissionsService(user, now)).xp.daily, 10);
        assert.equal(after.daily.id, `reto-${dayOf(now)}`);
    });

    it("ánimo: Spike preocupado por el duplicado; al congelarlo queda feliz. Taxie se alegra al separar", async () => {
        assert.equal((await moodOf("spike")).mood, "preocupado");
        const list = await listProposalsService(user);
        await approveProposalService(user, list.find((p) => p.rule === "DUPLICATE_SUB")!.id);
        await rejectProposalService(user, list.find((p) => p.rule === "FX_BUDGET")!.id);
        assert.equal((await moodOf("spike")).mood, "feliz");
        await approveProposalService(user, list.find((p) => p.rule === "TAX_SPLIT")!.id);
        assert.equal((await moodOf("taxie")).mood, "feliz");
        assert.equal((await moodOf("piggie")).mood, "atento");
        await setPauseAllService(user, true);
        assert.ok((await listMoodsService(user, now)).every((x) => x.mood === "dormido"));
        await setPauseAllService(user, false);
    });

    it("misiones de una vez: decidir y pausar suman; el XP nunca depende de montos", async () => {
        const m = await getMissionsService(user, now);
        assert.equal(m.missions.find((x) => x.id === "primera-decision")?.done, true);
        assert.equal(m.missions.find((x) => x.id === "pausa")?.done, true);
        // racha 4 (200) + decidir 20 + pausa 20 + fondo 40 + reto 10
        assert.deepEqual([m.xp.total, m.xp.level], [290, 2]);
    });

    it("ranking: tú contra 5 usuarios ficticios marcados como demo, ordenado por XP", async () => {
        const r = await getRankingService(user, now);
        assert.equal(r.entries.length, 6);
        assert.equal(r.entries.filter((e) => e.demo).length, 5);
        const you = r.entries.find((e) => e.you)!;
        assert.deepEqual([you.xp, you.demo, you.position], [290, false, 3]);
        assert.match(r.note, /ficticios/);
        assert.ok(r.entries.every((e, i) => i === 0 || r.entries[i - 1]!.xp >= e.xp));
    });
});
