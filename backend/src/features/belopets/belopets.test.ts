import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { audit } from "./engine/auditor.js";
import { buildProposals, piggieAmount, taxieAmount } from "./engine/rules.js";
import type { BelopetsState, PetConfig, PetType, Proposal, ProposalContext } from "./types/index.js";

/** Reglas fijas y Auditor: deterministas, sin LLM. `npm test`. */

const pets = (off: PetType[] = [], maxPerMove = 200): Record<PetType, PetConfig> => {
    const pet = (type: PetType): PetConfig => ({ type, enabled: !off.includes(type), maxPerMove, mode: "equilibrado" });
    return { piggie: pet("piggie"), spike: pet("spike"), taxie: pet("taxie"), auditor: pet("auditor") };
};

const musica = { id: "s-musica", name: "Música+", amount: 9.99, chargesThisMonth: 2, daysSinceLastUse: 1, duplicateFrozen: false };

const ctx = (over: Partial<ProposalContext> = {}): ProposalContext => ({
    income: 500,
    free: 500,
    yieldBalance: 150,
    rules: {
        taxie: { percent: 15 },
        piggie: { minFree: 300, maxToYield: 100, mode: "equilibrado" },
        spike: { duplicates: true, unused: false, unusual: false },
    },
    pets: pets(),
    subscriptions: [musica],
    ...over,
});

const byPet = (list: readonly Proposal[], type: PetType) => list.find((p) => p.petType === type);
const balances = (disponible: number) => ({ disponible, impuestos: 0, rendimiento: 0 });
const auditState = (p: Record<PetType, PetConfig>): Pick<BelopetsState, "pets" | "subscriptions"> => ({ pets: p, subscriptions: [musica] });

describe("reglas fijas", () => {
    it("Taxie separa el % exacto del pago", () => {
        assert.equal(taxieAmount(500, 15), 75);
        assert.equal(taxieAmount(333.33, 25), 83.33);
    });

    it("Piggie respeta saldo mínimo y techo, nunca negativo", () => {
        assert.equal(piggieAmount(425, 300, 100), 100);
        assert.equal(piggieAmount(350, 300, 100), 50);
        assert.equal(piggieAmount(250, 300, 100), 0);
    });

    it("arco de la demo: $75 impuestos, $100 a rendimiento ($4.50/año), congelar Música+", () => {
        const list = buildProposals(ctx());
        assert.deepEqual(list.map((p) => [p.petType, p.amount]), [["taxie", 75], ["piggie", 100], ["spike", 9.99]]);
        assert.match(byPet(list, "piggie")!.explanation, /\$4\.50 al año/);
        assert.deepEqual(byPet(list, "spike")!.effect, { kind: "freeze-duplicate", subscriptionId: "s-musica" });
        assert.ok(list.every((p) => p.status === "pending" && p.reviewedByAuditor));
    });

    it("Piggie calcula sobre lo que deja Taxie (prioridad)", () => {
        // 420 libres: sin Taxie movería 100; tras separar 75 quedan 345 → 45.
        assert.equal(byPet(buildProposals(ctx({ free: 420 })), "piggie")!.amount, 45);
    });

    it("un pet apagado no propone", () => {
        const list = buildProposals(ctx({ pets: pets(["taxie", "spike"]) }));
        assert.deepEqual(list.map((p) => p.petType), ["piggie"]);
    });

    it("Spike sin regla de duplicados o con el cobro ya congelado no propone", () => {
        const rules = { ...ctx().rules, spike: { duplicates: false, unused: false, unusual: false } };
        assert.equal(byPet(buildProposals(ctx({ rules })), "spike"), undefined);
        assert.equal(byPet(buildProposals(ctx({ subscriptions: [{ ...musica, duplicateFrozen: true }] })), "spike"), undefined);
    });
});

describe("Auditor", () => {
    const taxie = () => byPet(buildProposals(ctx()), "taxie")!;

    it("deja pasar una propuesta dentro de reglas", () => {
        assert.equal(audit(taxie(), auditState(pets()), balances(500)), null);
    });

    it("bloquea si supera el tope por movimiento", () => {
        assert.match(audit(taxie(), auditState(pets([], 50)), balances(500))!, /Supera tu tope de \$50/);
    });

    it("bloquea si no hay saldo suficiente", () => {
        assert.equal(audit(taxie(), auditState(pets()), balances(10)), "No hay saldo libre suficiente.");
    });

    it("bloquea si el pet está apagado", () => {
        assert.match(audit(taxie(), auditState(pets(["taxie"])), balances(500))!, /Taxie está apagado/);
    });
});

describe("servicios (PERSISTENCE=memory, usuaria valeria)", async () => {
    // Antes de importar: METACONFIG lee PERSISTENCE al cargar el módulo.
    process.env.PERSISTENCE = "memory";
    const { simulateIncomeService } = await import("./services/simulateIncome.service.js");
    const { listProposalsService } = await import("./services/listProposals.service.js");
    const { approveProposalService } = await import("./services/approveProposal.service.js");
    const { rejectProposalService } = await import("./services/rejectProposal.service.js");
    const { undoProposalService } = await import("./services/undoProposal.service.js");
    const { setPauseAllService } = await import("./services/setPauseAll.service.js");
    const { togglePetService } = await import("./services/togglePet.service.js");
    const { loadBoxAccounts, balancesOf } = await import("./services/loadBoxAccounts.service.js");
    const { listMovementsService } = await import("./services/listMovements.service.js");

    const user = "valeria";
    const errorCode = async (fn: () => Promise<unknown>): Promise<string> => {
        try {
            await fn();
        } catch (error) {
            return (error as { code?: string }).code ?? "SIN_CODIGO";
        }
        return "NO_FALLO";
    };
    const boxes = async () => balancesOf(await loadBoxAccounts(user));
    const cents = (n: number) => Math.round(n * 100) / 100;

    await simulateIncomeService(user);
    const proposals = await listProposalsService(user);
    const id = (t: PetType) => byPet(proposals, t)!.id;

    it("un pago genera las 3 propuestas del guion, sin bloqueos", () => {
        assert.deepEqual(proposals.map((p) => [p.petType, p.amount, p.auditorBlocked]), [
            ["taxie", 75, null],
            ["piggie", 100, null],
            ["spike", 9.99, null],
        ]);
    });

    it("aprobar ejecuta y deja el movimiento en el historial", async () => {
        const before = await boxes();
        await approveProposalService(user, id("taxie"));
        const after = await boxes();
        assert.equal(after.disponible, cents(before.disponible - 75));
        assert.equal(after.impuestos, cents(before.impuestos + 75));
        const [last] = await listMovementsService(user);
        assert.equal(last?.agent, "Taxie");
    });

    it("aprobar dos veces falla y no mueve plata de nuevo", async () => {
        const before = await boxes();
        assert.equal(await errorCode(() => approveProposalService(user, id("taxie"))), "PROPOSAL_NOT_PENDING");
        assert.deepEqual(await boxes(), before);
    });

    it("undo dentro de 30 s devuelve todo y marca el movimiento como deshecho", async () => {
        const before = await boxes();
        await undoProposalService(user, id("taxie"));
        assert.equal((await boxes()).disponible, cents(before.disponible + 75));
        const movements = await listMovementsService(user);
        assert.ok(movements.some((m) => m.agent === "Taxie" && m.status === "undone"));
    });

    it("undo fuera de la ventana falla", async () => {
        await approveProposalService(user, id("taxie"));
        assert.equal(await errorCode(() => undoProposalService(user, id("taxie"), Date.now() + 40_000)), "UNDO_WINDOW_EXPIRED");
    });

    it("rechazar no mueve nada; rechazar otra vez falla", async () => {
        const before = await boxes();
        await rejectProposalService(user, id("spike"));
        assert.deepEqual(await boxes(), before);
        assert.equal(await errorCode(() => rejectProposalService(user, id("spike"))), "PROPOSAL_NOT_PENDING");
    });

    it("pet apagado: no se puede aprobar lo que propuso", async () => {
        await togglePetService(user, "piggie");
        assert.equal(await errorCode(() => approveProposalService(user, id("piggie"))), "PET_DISABLED");
        await togglePetService(user, "piggie");
    });

    it("pausa: bloquea aprobar y un pago nuevo no genera propuestas", async () => {
        await setPauseAllService(user, true);
        assert.equal(await errorCode(() => approveProposalService(user, id("piggie"))), "BELOPETS_PAUSED");
        await simulateIncomeService(user);
        assert.deepEqual((await listProposalsService(user)).map((p) => p.id), proposals.map((p) => p.id));
        await setPauseAllService(user, false);
    });

    it("el Auditor no se puede apagar", async () => {
        assert.equal(await errorCode(() => togglePetService(user, "auditor")), "PET_LOCKED");
    });

    // P1: reglas, pets, wallet y Belopets propios.
    const { updateRulesService } = await import("./services/updateRules.service.js");
    const { updatePetService } = await import("./services/updatePet.service.js");
    const { walletDepositService } = await import("./services/walletDeposit.service.js");
    const { walletSendService } = await import("./services/walletSend.service.js");
    const { createCustomPetService } = await import("./services/createCustomPet.service.js");
    const { updateCustomPetService } = await import("./services/updateCustomPet.service.js");
    const { deleteCustomPetService } = await import("./services/deleteCustomPet.service.js");
    const { listCustomPetsService } = await import("./services/listCustomPets.service.js");
    const { newCustomPetSchema } = await import("./dto/belopets.request.dto.js");

    it("cambiar la regla de Taxie aplica al próximo pago (20% de $500 = $100)", async () => {
        await updateRulesService(user, { petType: "taxie", rules: { percent: 20 } });
        await simulateIncomeService(user);
        assert.equal(byPet(await listProposalsService(user), "taxie")?.amount, 100);
        await updateRulesService(user, { petType: "taxie", rules: { percent: 15 } });
    });

    it("el modo de Piggie es el mismo en su pet y en su regla; el Auditor no se edita", async () => {
        await updatePetService(user, "piggie", { mode: "intenso" });
        const { getBelopetsState } = await import("./state/belopetsStore.js");
        assert.equal(getBelopetsState(user).rules.piggie.mode, "intenso");
        await updatePetService(user, "piggie", { mode: "equilibrado" });
        assert.equal(await errorCode(() => updatePetService(user, "auditor", { maxPerMove: 999 })), "PET_LOCKED");
    });

    it("wallet: ingresar suma; enviar más de lo libre falla sin mover nada", async () => {
        const before = await boxes();
        await walletDepositService(user, 50);
        assert.equal((await boxes()).disponible, cents(before.disponible + 50));
        const after = await boxes();
        assert.equal(await errorCode(() => walletSendService(user, "$mama", after.disponible + 1)), "INSUFFICIENT_BALANCE");
        assert.deepEqual(await boxes(), after);
    });

    it("Belopet propio: solo herramientas del catálogo e iconos data:image", () => {
        const ok = { name: "Lupe", job: "", icon: "data:image/svg+xml,x", tools: ["leer_saldo"], maxPerMove: 0, mode: "cauteloso" };
        assert.equal(newCustomPetSchema.safeParse(ok).success, true);
        assert.equal(newCustomPetSchema.safeParse({ ...ok, tools: ["borrar_cuenta"] }).success, false);
        assert.equal(newCustomPetSchema.safeParse({ ...ok, tools: [] }).success, false);
        assert.equal(newCustomPetSchema.safeParse({ ...ok, icon: "https://rastreo.example/x.png" }).success, false);
    });

    it("Belopet propio: crear, apagar y borrar", async () => {
        const pet = await createCustomPetService(user, {
            name: "Lupe",
            job: "",
            icon: "data:image/svg+xml,x",
            tools: ["leer_saldo", "leer_saldo"],
            maxPerMove: 0,
            mode: "cauteloso",
        });
        assert.deepEqual([pet.job, pet.tools, pet.enabled], ["Mi Belopet", ["leer_saldo"], true]);
        assert.equal((await updateCustomPetService(user, pet.id, { toggle: true })).enabled, false);
        await deleteCustomPetService(user, pet.id);
        assert.deepEqual(await listCustomPetsService(user), []);
        assert.equal(await errorCode(() => updateCustomPetService(user, pet.id, { toggle: true })), "CUSTOM_PET_NOT_FOUND");
    });
});
