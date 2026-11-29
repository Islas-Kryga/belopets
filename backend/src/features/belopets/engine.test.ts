import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { audit, dayOf } from "./engine/auditor.js";
import { BOX_GOALS, PET_DEFAULTS } from "./engine/catalog.js";
import { isSafeRewrite } from "./engine/explain.js";
import { buildPlan, piggieAmount, taxieAmount } from "./engine/rules.js";
import type {
    AuditContext,
    Bill,
    PetConfig,
    PetType,
    Proposal,
    ProposalContext,
    RuleId,
    RuleSet,
    Subscription,
} from "./types/index.js";

/** Motor de reglas y Auditor: deterministas, sin LLM ni base. `npm test`. */

const NOW = new Date("2026-11-28T15:00:00.000Z");
const TYPES: PetType[] = ["piggie", "spike", "taxie", "auditor"];

const pets = (over: Partial<Record<PetType, Partial<PetConfig>>> = {}): Record<PetType, PetConfig> =>
    Object.fromEntries(
        TYPES.map((type) => [type, { type, enabled: true, mode: "equilibrado", ...PET_DEFAULTS[type], ...over[type] }]),
    ) as Record<PetType, PetConfig>;

const musica: Subscription = { id: "s-musica", name: "Música+", amount: 9.99, chargesThisMonth: 2, daysSinceLastUse: 1, duplicateFrozen: false, cancelled: false };
const video: Subscription = { id: "s-video", name: "Cine en casa", amount: 7.5, chargesThisMonth: 1, daysSinceLastUse: 74, duplicateFrozen: false, cancelled: false };
const arriendo = (over: Partial<Bill> = {}): Bill => ({ id: "b-arriendo", name: "Arriendo", amount: 350, previousAmount: 350, dueInDays: 1, paid: false, ...over });

const RULES: RuleSet = {
    taxie: { percent: 15 },
    piggie: { minFree: 300, maxToYield: 100, mode: "equilibrado", emergencyGoal: 300 },
    spike: { duplicates: true, unused: false, unusual: false },
};

const ctx = (over: Partial<ProposalContext> = {}): ProposalContext => ({
    income: 500,
    balances: { disponible: 500, impuestos: 108, rendimiento: 150, emergencias: 300 },
    rules: RULES,
    pets: pets(),
    subscriptions: [musica, video],
    bills: [],
    goals: BOX_GOALS,
    pending: [],
    now: NOW,
    ...over,
});

const plan = (over: Partial<ProposalContext> = {}) => buildPlan(ctx(over));
const rulesOf = (list: readonly Proposal[]): [RuleId, number][] => list.map((p) => [p.rule, p.amount]);
const byRule = (list: readonly Proposal[], rule: RuleId): Proposal => {
    const found = list.find((p) => p.rule === rule);
    assert.ok(found, `falta ${rule}`);
    return found;
};

const actx = (over: Partial<AuditContext> = {}): AuditContext => ({
    pets: pets(),
    subscriptions: [musica, video],
    bills: [],
    localBalance: 0,
    localBills: [],
    proposals: [],
    spentToday: { date: dayOf(NOW), total: 0, byPet: {} },
    balances: { disponible: 500, impuestos: 108, rendimiento: 150, emergencias: 300 },
    now: NOW,
    ...over,
});
const taxie = (): Proposal => byRule(plan().proposals, "TAX_SPLIT");
const codeOf = (p: Proposal, over: Partial<AuditContext> = {}) => audit(p, actx(over))?.code ?? null;

describe("motor de reglas fijas", () => {
    it("Taxie separa el % exacto del pago (10/15/20/25), en centavos", () => {
        assert.deepEqual([10, 15, 20, 25].map((pct) => taxieAmount(500, pct)), [50, 75, 100, 125]);
        assert.equal(taxieAmount(333.33, 25), 83.33);
    });

    it("Piggie respeta saldo mínimo y techo, nunca negativo", () => {
        assert.equal(piggieAmount(425, 300, 100), 100);
        assert.equal(piggieAmount(350, 300, 100), 50);
        assert.equal(piggieAmount(250, 300, 100), 0);
    });

    it("arco de la demo: $75 impuestos, $100 a rendimiento ($4.50 al año), congelar Música+", () => {
        const { proposals, skipped } = plan();
        assert.deepEqual(rulesOf(proposals), [["TAX_SPLIT", 75], ["IDLE_SWEEP", 100], ["DUPLICATE_SUB", 9.99]]);
        assert.match(byRule(proposals, "TAX_SPLIT").explanation, /estimación/);
        assert.match(byRule(proposals, "IDLE_SWEEP").explanation, /\$4\.50 al año/);
        assert.deepEqual(byRule(proposals, "DUPLICATE_SUB").effect, { kind: "freeze-duplicate", subscriptionId: "s-musica" });
        assert.ok(proposals.every((p) => p.status === "pending" && p.reviewedByAuditor && p.createdAt === NOW.toISOString()));
        assert.deepEqual(skipped, []);
    });

    it("prioridad: Piggie calcula sobre lo que deja Taxie", () => {
        // 420 libres: sin Taxie movería 100; tras separar 75 quedan 345 → 45.
        const { proposals } = plan({ balances: { disponible: 420, impuestos: 0, rendimiento: 0, emergencias: 300 } });
        assert.equal(byRule(proposals, "IDLE_SWEEP").amount, 45);
    });

    it("el modo cambia cuánto mueve Piggie, sin pasar su tope por movimiento", () => {
        const mode = (m: RuleSet["piggie"]["mode"], maxPerMove = 100) =>
            byRule(plan({ rules: { ...RULES, piggie: { ...RULES.piggie, mode: m } }, pets: pets({ piggie: { maxPerMove } }) }).proposals, "IDLE_SWEEP").amount;
        assert.equal(mode("cauteloso"), 50);
        assert.equal(mode("intenso"), 100); // 150 por modo, pero su tope es 100
        assert.equal(mode("intenso", 200), 125); // con más tope: lo libre sobre $300
    });

    it("emergencias bajo la meta: primero el fondo, después rendimiento", () => {
        const { proposals } = plan({ balances: { disponible: 500, impuestos: 0, rendimiento: 0, emergencias: 200 } });
        assert.deepEqual(rulesOf(proposals).slice(0, 3), [["TAX_SPLIT", 75], ["EMERGENCY_FIRST", 100], ["IDLE_SWEEP", 25]]);
    });

    it("emergencias muy abajo: Piggie llena hasta su tope y no pone nada a rendir", () => {
        const { proposals, skipped } = plan({ balances: { disponible: 500, impuestos: 0, rendimiento: 0, emergencias: 50 } });
        assert.equal(byRule(proposals, "EMERGENCY_FIRST").amount, 100);
        assert.equal(proposals.some((p) => p.rule === "IDLE_SWEEP"), false);
        assert.match(skipped.find((s) => s.rule === "IDLE_SWEEP")!.reason, /primero llena tu fondo de emergencias/);
    });

    it("pagos fijos primero: Piggie espera y deja la razón", () => {
        const { proposals, skipped } = plan({ bills: [arriendo()] });
        assert.deepEqual(rulesOf(proposals), [["BILL_PAY", 350], ["TAX_SPLIT", 75], ["DUPLICATE_SUB", 9.99]]);
        assert.equal(
            skipped.find((s) => s.rule === "IDLE_SWEEP")?.reason,
            "Piggie esperó: mañana pagas Arriendo ($350) y no quiso dejarte corta.",
        );
    });

    it("pago fijo que subió: Spike avisa; uno lejano no se propone todavía", () => {
        const internet = { id: "b-net", name: "Internet", amount: 30, previousAmount: 25, dueInDays: 2, paid: false };
        assert.match(byRule(plan({ bills: [internet] }).proposals, "BILL_PAY").explanation, /subió de \$25 a \$30/);
        assert.equal(plan({ bills: [arriendo({ dueInDays: 9 })] }).proposals.some((p) => p.rule === "BILL_PAY"), false);
    });

    it("Taxie no deja sin plata un pago fijo: espera con razón", () => {
        const { proposals, skipped } = plan({
            balances: { disponible: 300, impuestos: 0, rendimiento: 0, emergencias: 300 },
            bills: [arriendo({ amount: 290, previousAmount: 290, dueInDays: 0 })],
        });
        assert.equal(proposals.some((p) => p.rule === "TAX_SPLIT"), false);
        assert.match(skipped.find((s) => s.rule === "TAX_SPLIT")!.reason, /Taxie esperó/);
    });

    it("regla sin datos no propone: sin pago, sin suscripciones, sin pagos fijos", () => {
        const { proposals, skipped } = plan({
            income: 0,
            subscriptions: [],
            bills: [],
            balances: { disponible: 300, impuestos: 0, rendimiento: 0, emergencias: 300 },
        });
        assert.deepEqual(proposals, []);
        assert.deepEqual(skipped, []);
    });

    it("lo pendiente ya tiene plata apartada y no se propone dos veces", () => {
        const first = plan().proposals;
        // Segundo pago con lo anterior sin responder: 1000 libres - 175 apartados = 825.
        const second = plan({ pending: first, balances: { disponible: 1000, impuestos: 108, rendimiento: 150, emergencias: 300 } }).proposals;
        assert.deepEqual(rulesOf(second), [["TAX_SPLIT", 75], ["IDLE_SWEEP", 100]]);
        assert.equal(byRule(second, "IDLE_SWEEP").before.value, 750);
    });

    it("lo que rechazaste no vuelve a proponerse en 24 h", () => {
        const freeze = byRule(plan().proposals, "DUPLICATE_SUB");
        const rejected = { ...freeze, status: "rejected" as const };
        assert.equal(plan({ pending: [rejected] }).proposals.some((p) => p.rule === "DUPLICATE_SUB"), false);
        const later = new Date(NOW.getTime() + 25 * 3600_000);
        assert.equal(plan({ pending: [rejected], now: later }).proposals.some((p) => p.rule === "DUPLICATE_SUB"), true);
    });

    it("suscripción sin uso 60+ días: Spike propone cancelarla si la regla está activa", () => {
        assert.equal(plan().proposals.some((p) => p.rule === "UNUSED_SUB"), false);
        const { proposals } = plan({ rules: { ...RULES, spike: { ...RULES.spike, unused: true } } });
        assert.deepEqual(byRule(proposals, "UNUSED_SUB").effect, { kind: "cancel-subscription", subscriptionId: "s-video" });
    });

    it("un pet apagado no propone", () => {
        const { proposals } = plan({ pets: pets({ taxie: { enabled: false }, spike: { enabled: false } }) });
        assert.deepEqual(proposals.map((p) => p.petType), ["piggie"]);
    });
});

describe("Auditor", () => {
    it("deja pasar una propuesta dentro de reglas", () => {
        assert.equal(audit(taxie(), actx()), null);
    });

    it("tope por movimiento del pet", () => {
        const issue = audit(taxie(), actx({ pets: pets({ taxie: { maxPerMove: 50 } }) }));
        assert.equal(issue?.code, "CAP_EXCEEDED");
        assert.match(issue!.reason, /Supera el tope de Taxie: \$50/);
    });

    it("tope general de $500 por movimiento, aunque el pet tenga más", () => {
        const big = byRule(
            plan({ bills: [arriendo({ amount: 600 })], balances: { disponible: 2000, impuestos: 0, rendimiento: 0, emergencias: 300 } }).proposals,
            "BILL_PAY",
        );
        const issue = audit(big, actx({ pets: pets({ spike: { maxPerMove: 900, dailyCap: 900 } }), bills: [arriendo({ amount: 600 })], balances: { disponible: 2000, impuestos: 0, rendimiento: 0, emergencias: 300 } }));
        assert.equal(issue?.code, "CAP_EXCEEDED");
        assert.match(issue!.reason, /tope general de \$500/);
    });

    it("tope diario del pet y tope diario general ($1,000)", () => {
        const day = dayOf(NOW);
        assert.equal(codeOf(taxie(), { spentToday: { date: day, total: 250, byPet: { taxie: 250 } } }), "DAILY_CAP_EXCEEDED");
        assert.equal(codeOf(taxie(), { spentToday: { date: day, total: 950, byPet: {} } }), "DAILY_CAP_EXCEEDED");
    });

    it("el tope diario se reinicia al otro día", () => {
        assert.equal(codeOf(taxie(), { spentToday: { date: "2026-11-27", total: 990, byPet: { taxie: 290 } } }), null);
    });

    it("saldo insuficiente", () => {
        assert.equal(codeOf(taxie(), { balances: { disponible: 10, impuestos: 0, rendimiento: 0, emergencias: 0 } }), "INSUFFICIENT_BALANCE");
    });

    it("pet apagado", () => {
        const issue = audit(taxie(), actx({ pets: pets({ taxie: { enabled: false } }) }));
        assert.equal(issue?.code, "PET_DISABLED");
        assert.match(issue!.reason, /Taxie está apagado/);
    });

    it("permiso: un pet sin la herramienta no ejecuta", () => {
        assert.equal(codeOf(taxie(), { pets: pets({ taxie: { tools: ["leer_saldo"] } }) }), "PERMISSION_DENIED");
    });

    it("propuesta vencida (24 h)", () => {
        assert.equal(codeOf(taxie(), { now: new Date(NOW.getTime() + 25 * 3600_000), spentToday: { date: "x", total: 0, byPet: {} } }), "PROPOSAL_EXPIRED");
    });

    it("ya resuelta: cobro congelado o propuesta gemela pendiente", () => {
        const freeze = byRule(plan().proposals, "DUPLICATE_SUB");
        assert.equal(codeOf(freeze, { subscriptions: [{ ...musica, duplicateFrozen: true }] }), "ALREADY_RESOLVED");
        const older = { ...freeze, id: "p-viejo", createdAt: "2026-11-27T00:00:00.000Z" };
        assert.equal(codeOf(freeze, { proposals: [older, freeze] }), "ALREADY_RESOLVED");
        assert.equal(codeOf(older, { proposals: [older, freeze] }), null);
    });

    it("una propuesta ya aprobada no se vuelve a revisar", () => {
        assert.equal(audit({ ...taxie(), status: "approved" }, actx({ balances: { disponible: 0, impuestos: 0, rendimiento: 0, emergencias: 0 } })), null);
    });
});

describe("explicación del LLM", () => {
    const template = "Te pagaron $500. Tu regla dice 15% para impuestos: separo $75. Es una estimación, no asesoría fiscal.";

    it("acepta una reescritura con las mismas cifras", () => {
        assert.equal(isSafeRewrite(template, "Llegaron $500 y, como pediste 15%, aparto $75 para impuestos. Es una estimación."), true);
    });

    it("rechaza cifras nuevas o recalculadas, y quitar 'estimación'", () => {
        assert.equal(isSafeRewrite(template, "Llegaron $500: aparto $80 para impuestos. Es una estimación."), false);
        assert.equal(isSafeRewrite(template, "Llegaron $500 y aparto $75 para impuestos."), false);
        assert.equal(isSafeRewrite(template, "   "), false);
    });
});
