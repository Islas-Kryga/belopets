import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Antes de importar: METACONFIG lee el entorno al cargar. Sin Gemini, las
// explicaciones son las plantillas y los tests no dependen de la red.
process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";

const { beloMcp } = await import("../beloMcp/index.js");
const { simulateIncomeService } = await import("./services/simulateIncome.service.js");
const { listProposalsService } = await import("./services/listProposals.service.js");
const { listDecisionsService } = await import("./services/listDecisions.service.js");
const { approveProposalService } = await import("./services/approveProposal.service.js");
const { rejectProposalService } = await import("./services/rejectProposal.service.js");
const { undoProposalService } = await import("./services/undoProposal.service.js");
const { setPauseAllService } = await import("./services/setPauseAll.service.js");
const { togglePetService } = await import("./services/togglePet.service.js");
const { loadBoxAccounts, balancesOf } = await import("./services/loadBoxAccounts.service.js");
const { listMovementsService } = await import("./services/listMovements.service.js");
const { getSettingsService } = await import("./services/getSettings.service.js");
const { updateSettingsService } = await import("./services/updateSettings.service.js");
const { updateRulesService } = await import("./services/updateRules.service.js");
const { updatePetService } = await import("./services/updatePet.service.js");
const { walletDepositService } = await import("./services/walletDeposit.service.js");
const { walletSendService } = await import("./services/walletSend.service.js");
const { walletConvertService } = await import("./services/walletConvert.service.js");
const { createCustomPetService } = await import("./services/createCustomPet.service.js");
const { updateCustomPetService } = await import("./services/updateCustomPet.service.js");
const { deleteCustomPetService } = await import("./services/deleteCustomPet.service.js");
const { listCustomPetsService } = await import("./services/listCustomPets.service.js");
const { newCustomPetSchema } = await import("./dto/belopets.request.dto.js");
const { getBelopetsState, setBelopetsState } = await import("./state/belopetsStore.js");
const { BelopetsMapper } = await import("./mappers/belopets.mapper.js");
import type { PetType, Proposal } from "./types/index.js";

/** Servicios de punta a punta: PERSISTENCE=memory, usuaria `valeria` del seed. */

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
const pendingOf = (list: readonly Proposal[], t: PetType) => list.filter((p) => p.petType === t && p.status === "pending");

describe("servicios (seed: Valeria acaba de recibir $500 de Estudio Nube)", async () => {
    const boot = await listProposalsService(user);
    const id = (t: PetType) => boot.find((p) => p.petType === t)!.id;

    it("al arrancar ya están las 4 propuestas del guion (con la conversión a pesos), sin bloqueos", async () => {
        assert.deepEqual(boot.map((p) => [p.petType, p.rule, p.amount, p.auditorBlocked]), [
            ["taxie", "TAX_SPLIT", 75, null],
            ["piggie", "IDLE_SWEEP", 100, null],
            ["spike", "DUPLICATE_SUB", 9.99, null],
            ["spike", "FX_BUDGET", 27.39, null],
        ]);
        assert.deepEqual(await boxes(), { disponible: 500, impuestos: 108, rendimiento: 150, emergencias: 300 });
    });

    it("el MCP simulado marca cada respuesta como simulada y exige aprobación", async () => {
        assert.equal((await beloMcp.getBalances(user)).source, "belo-mcp-simulado");
        assert.equal((await beloMcp.getYieldRate()).annualRate, 0.045);
        const sinAprobar = () =>
            beloMcp.executeApprovedOperation(user, { kind: "deposit", toKind: "debito", amount: 1 }, {} as never, null);
        assert.equal(await errorCode(sinAprobar), "PERMISSION_DENIED");
    });

    it("aprobar ejecuta por el MCP, devuelve las cajitas y deja el movimiento", async () => {
        const since = new Date().toISOString();
        // 1 s después de `since`: así el filtro no depende de que pase un milisegundo.
        const { proposal, boxes: after } = await approveProposalService(user, id("taxie"), new Date(Date.now() + 1000));
        assert.equal(proposal.status, "approved");
        assert.deepEqual([after.disponible?.balance, after.impuestos?.balance], [425, 183]);
        const [last] = await listMovementsService(user);
        assert.equal(last?.agent, "Taxie");
        // ?since= trae solo lo que cambió.
        assert.deepEqual((await listProposalsService(user, since)).map((p) => p.id), [id("taxie")]);
    });

    it("aprobar dos veces falla y no mueve plata de nuevo", async () => {
        const before = await boxes();
        assert.equal(await errorCode(() => approveProposalService(user, id("taxie"))), "ALREADY_RESOLVED");
        assert.deepEqual(await boxes(), before);
    });

    it("undo dentro de 30 s devuelve todo y marca el movimiento como deshecho", async () => {
        const { boxes: after } = await undoProposalService(user, id("taxie"));
        assert.equal(after.disponible?.balance, 500);
        const movements = await listMovementsService(user);
        assert.ok(movements.some((m) => m.agent === "Taxie" && m.status === "undone"));
        assert.equal(await errorCode(() => undoProposalService(user, id("taxie"))), "ALREADY_RESOLVED");
    });

    it("undo fuera de la ventana falla con PROPOSAL_EXPIRED", async () => {
        await approveProposalService(user, id("taxie"));
        assert.equal(await errorCode(() => undoProposalService(user, id("taxie"), Date.now() + 40_000)), "PROPOSAL_EXPIRED");
        assert.equal((await boxes()).disponible, 425);
    });

    it("un pago nuevo suma propuestas sin repetir el cobro duplicado pendiente", async () => {
        await simulateIncomeService(user);
        const list = await listProposalsService(user);
        assert.equal(pendingOf(list, "taxie").length, 1);
        assert.equal(pendingOf(list, "piggie").length, 2);
        assert.equal(pendingOf(list, "spike").filter((p) => p.rule !== "FX_BUDGET").length, 1);
        // 925 libres - 100 de Piggie - 75 de Taxie - 27.39 de la conversión de Spike = 722.61 antes de la 2.ª de Piggie.
        assert.equal(pendingOf(list, "piggie")[1]?.before.value, 722.61);
    });

    it("rechazar no mueve nada; rechazar otra vez falla", async () => {
        const before = await boxes();
        await rejectProposalService(user, id("spike"));
        assert.deepEqual(await boxes(), before);
        assert.equal(await errorCode(() => rejectProposalService(user, id("spike"))), "ALREADY_RESOLVED");
    });

    it("pet apagado: no se puede aprobar lo que propuso", async () => {
        await togglePetService(user, "piggie");
        assert.equal(await errorCode(() => approveProposalService(user, id("piggie"))), "PET_DISABLED");
        await togglePetService(user, "piggie");
    });

    it("pausa: bloquea aprobar y un pago nuevo no genera propuestas", async () => {
        await setPauseAllService(user, true);
        const before = (await listProposalsService(user)).length;
        assert.equal(await errorCode(() => approveProposalService(user, id("piggie"))), "PAUSED");
        await simulateIncomeService(user);
        assert.equal((await listProposalsService(user)).length, before);
        await setPauseAllService(user, false);
    });

    it("tope diario de Piggie ($200): la tercera del día queda bloqueada", async () => {
        const piggies = pendingOf(await listProposalsService(user), "piggie");
        for (const p of piggies) await approveProposalService(user, p.id);
        await simulateIncomeService(user);
        const third = pendingOf(await listProposalsService(user), "piggie")[0]!;
        assert.match(third.auditorBlocked ?? "", /tope de \$200 por día/);
        assert.equal(await errorCode(() => approveProposalService(user, third.id)), "DAILY_CAP_EXCEEDED");
    });

    it("lo que no existe responde NOT_FOUND", async () => {
        assert.equal(await errorCode(() => approveProposalService(user, "p-nada")), "NOT_FOUND");
    });

    it("el Auditor no se apaga ni se edita, y 'pedir mi aprobación' no se desactiva", async () => {
        assert.equal(await errorCode(() => togglePetService(user, "auditor")), "PERMISSION_DENIED");
        assert.equal(await errorCode(() => updatePetService(user, "auditor", { maxPerMove: 999 })), "PERMISSION_DENIED");
        assert.equal(await errorCode(() => updateSettingsService(user, { requireApproval: false })), "PERMISSION_DENIED");
        const settings = await getSettingsService(user);
        assert.deepEqual([settings.requireApproval, settings.maxPerMove, settings.maxPerDay], [true, 500, 1000]);
    });

    it("Pulpi solo lee: sin herramientas de dinero ni propuestas", async () => {
        const { pets } = await getBelopetsState(user);
        assert.deepEqual([pets.pulpi.maxPerMove, pets.pulpi.dailyCap, pets.pulpi.tools], [0, 0, ["leer_movimientos"]]);
        assert.ok((await listProposalsService(user)).every((p) => (p.petType as string) !== "pulpi"));
    });

    it("el tope de un pet no puede pasar el general de $500", async () => {
        assert.equal(await errorCode(() => updatePetService(user, "spike", { maxPerMove: 900 })), "CAP_EXCEEDED");
    });

    it("cambiar la regla de Taxie aplica al próximo pago (20% de $500 = $100)", async () => {
        await updateRulesService(user, { petType: "taxie", rules: { percent: 20 } });
        await simulateIncomeService(user);
        assert.equal(pendingOf(await listProposalsService(user), "taxie").at(-1)?.amount, 100);
        await updateRulesService(user, { petType: "taxie", rules: { percent: 15 } });
    });

    it("el modo de Piggie es el mismo en su pet y en su regla", async () => {
        await updatePetService(user, "piggie", { mode: "intenso" });
        assert.equal(getBelopetsState(user).rules.piggie.mode, "intenso");
        await updatePetService(user, "piggie", { mode: "equilibrado" });
    });

    it("decisiones: queda la lista de lo que una regla no propuso (puede estar vacía)", async () => {
        assert.ok(Array.isArray(await listDecisionsService(user)));
    });

    it("wallet por el MCP: ingresar suma; enviar más de lo libre falla sin mover nada", async () => {
        const before = await boxes();
        await walletDepositService(user, 50);
        assert.equal((await boxes()).disponible, cents(before.disponible + 50));
        const after = await boxes();
        assert.equal(await errorCode(() => walletSendService(user, "$mama", after.disponible + 1)), "INSUFFICIENT_BALANCE");
        assert.deepEqual(await boxes(), after);
    });

    it("convertir usa la mejor ruta con tasas y comisiones del MCP (USDT → MXN)", async () => {
        const tx = await walletConvertService(user, 10);
        assert.match(tx.note ?? "", /10 USDT por 182\.58 MXN\. Ruta USDT → USD → MXN/);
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
        assert.equal(await errorCode(() => updateCustomPetService(user, pet.id, { toggle: true })), "NOT_FOUND");
    });

    it("Belopet propio: sigue listándose tras el viaje a Supabase (createdAt llega como string)", async () => {
        const pet = await createCustomPetService(user, {
            name: "Prueba Orion",
            job: "Probar que aparece",
            icon: "data:image/svg+xml,x",
            tools: ["leer_saldo"],
            maxPerMove: 0,
            mode: "cauteloso",
        });
        // El estado se guarda en Supabase como JSON: al cargarlo, createdAt es
        // string, no Date. Antes, toCustomPetDTO rompía (toISOString) y GET
        // /custom-pets daba 500, así que /pets no mostraba el Belopet creado.
        const snapshot = JSON.parse(JSON.stringify(getBelopetsState(user)));
        setBelopetsState(user, snapshot);
        const listed = await listCustomPetsService(user);
        assert.equal(listed.length, 1);
        assert.equal(typeof listed[0]?.createdAt, "string");
        const dto = BelopetsMapper.toCustomPetDTO(listed[0]!);
        assert.equal(dto.name, "Prueba Orion");
        assert.equal(dto.createdAt, pet.createdAt.toISOString());
        await deleteCustomPetService(user, pet.id);
        assert.deepEqual(await listCustomPetsService(user), []);
    });
});
