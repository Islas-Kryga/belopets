/**
 * Estado en memoria para el puente del frontend (`features/frontend-bridge/`).
 *
 * Replica EXACTAMENTE los datos del mock del frontend (`frontend/core/mock-data.ts`):
 * mismo pago de $500, mismas cajas (libre $500, impuestos $108, rindiendo $150),
 * mismas reglas (Taxie 15%, Piggie libre > $300 y mueve $100, Spike duplicados)
 * y las mismas 3 propuestas. Así el frontend puede apuntar al backend real
 * con `NEXT_PUBLIC_API_URL` sin notar el cambio.
 *
 * Es un puente para el demo, no la persistencia final: cuando Luis/Josias
 * conecten MySQL y el MCP, este estado se reemplaza por la base y las tools
 * reales. Las propuestas mueven las cajas en memoria igual que el mock.
 */

export type WorkerPetType = "piggie" | "spike" | "taxie";
export type PetType = WorkerPetType | "auditor";
export type PetMode = "cauteloso" | "equilibrado" | "intenso";

export interface Pet {
    readonly type: PetType;
    readonly name: string;
    readonly job: string;
    readonly description: string;
    readonly can: readonly string[];
    readonly cannot: readonly string[];
    readonly maxPerMove: number;
    mode: PetMode;
    enabled: boolean;
    readonly locked: boolean;
}

export interface Snapshot {
    readonly label: string;
    readonly value: number;
    readonly unit: string;
}

export type ProposalEffect =
    | { readonly kind: "move"; readonly from: string; readonly to: string; readonly amount: number }
    | { readonly kind: "freeze-duplicate"; readonly subscriptionId: string };

export interface Proposal {
    readonly id: string;
    readonly petType: WorkerPetType;
    readonly order: number;
    readonly title: string;
    readonly ruleTitle: string;
    readonly explanation: string;
    readonly amount: number;
    readonly reviewedByAuditor: boolean;
    readonly auditorBlocked: string | null;
    status: "pending" | "approved" | "rejected";
    approvedAt: string | null;
    readonly effect: ProposalEffect;
    readonly before: Snapshot;
    readonly after: readonly Snapshot[];
    readonly doneTitle: string;
    readonly doneWhy: string;
}

export interface Box {
    readonly id: string;
    readonly name: string;
    amount: number;
}

export interface Subscription {
    readonly id: string;
    readonly name: string;
    readonly amount: number;
    chargesThisMonth: number;
    duplicateFrozen: boolean;
}

export interface RuleSet {
    taxie: { percent: 10 | 15 | 20 | 25 };
    piggie: { minFree: number; maxToYield: number; mode: PetMode };
    spike: { duplicates: boolean; unused: boolean; unusual: boolean };
}

export interface Settings {
    name: string;
    belotag: string;
    maxPerDay: number;
    requireApproval: boolean;
    streakQuincenas?: number;
    streakDaysLeft?: number;
    streakXp?: number;
    whatsappReports?: boolean;
    fxAlertEnabled?: boolean;
    fxAlertThreshold?: number;
    autoDepositRindiendo?: boolean;
    autoDepositImpuestos?: boolean;
}

export interface ReferralMission {
    readonly id: string;
    readonly title: string;
    done: boolean;
}

export interface Referral {
    readonly code: string;
    readonly referrerReward: number;
    readonly referredReward: number;
    readonly invited: number;
    readonly earned: number;
    readonly missions: ReferralMission[];
}

export interface DailyChallenge {
    readonly id: string;
    readonly title: string;
    readonly xp: number;
    done: boolean;
}

export interface Mission {
    readonly id: string;
    readonly title: string;
    readonly xp: number;
    done: boolean;
    readonly pet: WorkerPetType;
}

export interface CustomPet {
    id: string;
    name: string;
    job: string;
    icon: string;
    tools: string[];
    maxPerMove: number;
    mode: PetMode;
    enabled: boolean;
    createdAt: string;
}

export interface Movement {
    id: string;
    actor: string;
    title: string;
    amount: number;
    direction: "in" | "out" | "internal" | "none";
    createdAt: string;
    why: string;
    status: "done" | "rejected";
}

const USDT_TO_LOCAL_RATE = 18.2;
const USDT_TO_LOCAL_CURRENCY = "MXN";

const PAYMENT_AMOUNT = 500;

const round = (n: number): number => Math.round(n * 100) / 100;

const pets: Pet[] = [
    {
        type: "piggie",
        name: "Piggie",
        job: "Ahorro y rendimiento",
        description: "Encuentra plata quieta y te propone ponerla a rendir.",
        can: ["Encuentra plata quieta en tu cuenta", "Te propone moverla a rendimiento"],
        cannot: ["Nunca mueve dinero sin tu aprobación", "No envía plata a otras cuentas"],
        maxPerMove: 200,
        mode: "equilibrado",
        enabled: true,
        locked: false,
    },
    {
        type: "spike",
        name: "Spike",
        job: "Suscripciones y cobros raros",
        description: "Vigila cobros duplicados, suscripciones sin uso y gastos raros.",
        can: ["Detecta cobros duplicados o raros", "Te propone congelar o cancelar"],
        cannot: ["Nunca cancela nada sin tu aprobación", "No ve tus claves ni datos de acceso"],
        maxPerMove: 200,
        mode: "equilibrado",
        enabled: true,
        locked: false,
    },
    {
        type: "taxie",
        name: "Taxie",
        job: "Impuestos de freelancer",
        description: "Separa el porcentaje de impuestos cada vez que te pagan.",
        can: ["Separa tu % de impuestos al llegar un pago", "Te muestra cuánto llevas guardado"],
        cannot: ["Nunca mueve dinero sin tu aprobación", "No paga impuestos ni da asesoría fiscal"],
        maxPerMove: 200,
        mode: "equilibrado",
        enabled: true,
        locked: false,
    },
    {
        type: "auditor",
        name: "Auditor",
        job: "Revisa todo antes que tú",
        description: "Revisa cada propuesta contra tus topes y la explica en simple. Si algo no cuadra, la detiene.",
        can: ["Revisa cada propuesta contra tus topes", "Escribe la explicación en simple"],
        cannot: ["No mueve dinero", "No aprueba nada por ti"],
        maxPerMove: 0,
        mode: "cauteloso",
        enabled: true,
        locked: true,
    },
];

const boxes: Box[] = [
    { id: "disponible", name: "Libre", amount: PAYMENT_AMOUNT },
    { id: "impuestos", name: "Impuestos", amount: 108 },
    { id: "rendimiento", name: "Rindiendo", amount: 150 },
];

const subscriptions: Subscription[] = [
    { id: "s-musica", name: "Música+", amount: 9.99, chargesThisMonth: 2, duplicateFrozen: false },
    { id: "s-video", name: "Cine en casa", amount: 7.5, chargesThisMonth: 1, duplicateFrozen: false },
    { id: "s-nube", name: "Nube de fotos", amount: 2.99, chargesThisMonth: 1, duplicateFrozen: false },
];

const rules: RuleSet = {
    taxie: { percent: 15 },
    piggie: { minFree: 300, maxToYield: 100, mode: "equilibrado" },
    spike: { duplicates: true, unused: false, unusual: false },
};

const settings: Settings = { name: "Valeria", belotag: "$valeria", maxPerDay: 1000, requireApproval: true, streakQuincenas: 3, streakDaysLeft: 4, streakXp: 150, whatsappReports: true, fxAlertEnabled: true, fxAlertThreshold: 17.5, autoDepositRindiendo: false, autoDepositImpuestos: true };

const referral: Referral = {
    code: "$valeria",
    referrerReward: 3,
    referredReward: 5,
    invited: 2,
    earned: 3,
    missions: [
        { id: "r-m1", title: "Tu amigo crea su cuenta en Belo", done: true },
        { id: "r-m2", title: "Tu amigo completa su primera misión", done: false },
        { id: "r-m3", title: "Tu amigo completa una misión más", done: false },
    ],
};

const dailyChallenge: DailyChallenge = {
    id: "d-hoy",
    title: "Revisa tus suscripciones sin uso",
    xp: 20,
    done: false,
};

const missions: Mission[] = [
    { id: "m-racha", title: "Entra 3 días seguidos", xp: 30, done: false, pet: "piggie" },
    { id: "m-spike", title: "Congela un cobro duplicado", xp: 40, done: true, pet: "spike" },
    { id: "m-taxie", title: "Separa los impuestos de un pago", xp: 30, done: false, pet: "taxie" },
];

const customPets: CustomPet[] = [];

let movementCounter = 1;
let customPetCounter = 1;

const initialMovements = (): Movement[] => [
    {
        id: "m-income",
        actor: "belo",
        title: "Pago recibido",
        amount: PAYMENT_AMOUNT,
        direction: "in",
        createdAt: new Date(Date.now() - 2 * 60000).toISOString(),
        why: "Llegó tu pago de tu cliente. Belo Bot les pasó la tarea a tus pets.",
        status: "done",
    },
    {
        id: "m-past-musica-2",
        actor: "spike",
        title: "Música+ mensual · 2º cobro",
        amount: 9.99,
        direction: "out",
        createdAt: new Date(Date.now() - 24 * 3600000).toISOString(),
        why: "Mismo monto dos minutos después. Spike lo marcó como posible duplicado y te propone congelarlo.",
        status: "done",
    },
    {
        id: "m-past-spike-dup",
        actor: "spike",
        title: "Cobro duplicado de Nube de fotos · Rechazado por ti",
        amount: 2.99,
        direction: "out",
        createdAt: new Date(Date.now() - 12 * 24 * 3600000).toISOString(),
        why: "Spike propuso congelarlo, pero preferiste dejarlo pasar.",
        status: "rejected",
    },
];

let movements: Movement[] = initialMovements();

function validAmount(amount: unknown, max?: number): number {
    const n = round(Number(amount));
    if (!Number.isFinite(n) || n <= 0) throw new Error("Escribe un monto mayor a 0.");
    if (max !== undefined && n > max) throw new Error("No te alcanza el saldo libre para ese monto.");
    return n;
}

function addMovement(m: Omit<Movement, "id" | "createdAt">): Movement {
    const movement: Movement = {
        ...m,
        id: `m-${movementCounter++}`,
        createdAt: new Date().toISOString(),
    };
    movements.unshift(movement);
    return movement;
}

interface ProposalState {
    status: Proposal["status"];
    approvedAt: string | null;
    appliedAmount: number;
}

const proposalStates: Record<WorkerPetType, ProposalState> = {
    taxie: { status: "pending", approvedAt: null, appliedAmount: 0 },
    piggie: { status: "pending", approvedAt: null, appliedAmount: 0 },
    spike: { status: "pending", approvedAt: null, appliedAmount: 0 },
};

let paused = false;

const box = (id: string): Box => boxes.find((b) => b.id === id) as Box;

function auditorCheck(p: Proposal): string | null {
    if (p.status !== "pending" || p.effect.kind !== "move") return null;
    const cap = pets.find((pet) => pet.type === p.petType)?.maxPerMove ?? 0;
    if (p.amount <= 0) return "No hay plata quieta para mover según tu regla.";
    if (p.amount > cap) return `Supera tu tope de $${cap} por movimiento.`;
    if (box(p.effect.from).amount < p.amount) return "No hay saldo libre suficiente.";
    return null;
}

function buildProposal(type: WorkerPetType): Proposal {
    const state = proposalStates[type];
    const free = box("disponible").amount;
    const base = {
        id: `p-${type}`,
        petType: type,
        reviewedByAuditor: true,
        status: state.status,
        approvedAt: state.approvedAt,
    } as const;

    if (type === "taxie") {
        const percent = 15;
        const amount = state.status === "approved" ? state.appliedAmount : round((PAYMENT_AMOUNT * percent) / 100);
        const before = state.status === "approved" ? round(free + amount) : free;
        return {
            ...base,
            order: 1,
            title: `Separar $${amount} para impuestos`,
            ruleTitle: `${percent}% de cada pago a impuestos`,
            explanation: `Te pagaron $${PAYMENT_AMOUNT}. Tu regla dice ${percent}% para impuestos: separo $${amount}. Es una estimación.`,
            amount,
            auditorBlocked: null,
            effect: { kind: "move", from: "disponible", to: "impuestos", amount },
            before: { label: "libres", value: before, unit: "usd" },
            after: [{ label: "libres", value: round(before - amount), unit: "usd" }],
            doneTitle: `Separó $${amount} para impuestos`,
            doneWhy: `Taxie separó $${amount} porque tu regla dice ${percent}% de cada pago.`,
        };
    }

    if (type === "piggie") {
        const minFree = 300;
        const maxToYield = 100;
        const before = state.status === "approved" ? round(free + state.appliedAmount) : free;
        const amount =
            state.status === "approved"
                ? state.appliedAmount
                : round(Math.max(0, Math.min(maxToYield, before - minFree)));
        const yearly = Math.round(amount * 0.04);
        return {
            ...base,
            order: 2,
            title: `Mover $${amount} a rendimiento`,
            ruleTitle: `Saldo libre mayor a $${minFree} al llegar un pago`,
            explanation: `De los $${before}, $${amount} están quietos a $0. En rendimiento generarían aprox. $${yearly} al año.`,
            amount,
            auditorBlocked: null,
            effect: { kind: "move", from: "disponible", to: "rendimiento", amount },
            before: { label: "libres", value: before, unit: "usd" },
            after: [
                { label: "libres", value: round(before - amount), unit: "usd" },
                {
                    label: "rindiendo",
                    value: round(box("rendimiento").amount + (state.status === "approved" ? 0 : amount)),
                    unit: "usd",
                },
            ],
            doneTitle: `Movió $${amount} a rendimiento`,
            doneWhy: `Piggie movió $${amount} porque tu saldo libre pasó de $${minFree} al llegar un pago.`,
        };
    }

    const sub = subscriptions.find((s) => s.id === "s-musica") as Subscription;
    return {
        ...base,
        order: 3,
        title: "Congelar el cobro duplicado",
        ruleTitle: "Avisarme de cobros duplicados",
        explanation: "Tu suscripción de música se cobró dos veces este mes. ¿Congelo el duplicado?",
        amount: sub.amount,
        auditorBlocked: null,
        effect: { kind: "freeze-duplicate", subscriptionId: sub.id },
        before: { label: "cobros", value: 2, unit: "cobros" },
        after: [{ label: "cobro", value: 1, unit: "cobros" }],
        doneTitle: "Congeló el cobro duplicado",
        doneWhy: "Spike congeló el cobro repetido de tu música porque tu regla dice avisarte de cobros duplicados.",
    };
}

function applyEffect(p: Proposal, direction: 1 | -1): void {
    const effect = p.effect;
    if (effect.kind === "move") {
        box(effect.from).amount = round(box(effect.from).amount - direction * effect.amount);
        box(effect.to).amount = round(box(effect.to).amount + direction * effect.amount);
        return;
    }
    const sub = subscriptions.find((s) => s.id === effect.subscriptionId) as Subscription;
    sub.duplicateFrozen = direction === 1;
    sub.chargesThisMonth = direction === 1 ? 1 : 2;
}

export const demoState = {
    getPets: (): Pet[] => pets,
    findPet: (type: string): Pet | undefined => pets.find((p) => p.type === type),
    togglePet: (type: string): Pet | null => {
        const pet = pets.find((p) => p.type === type);
        if (!pet || pet.locked) return null;
        pet.enabled = !pet.enabled;
        return pet;
    },
    getProposals: (): Proposal[] =>
        (["taxie", "piggie", "spike"] as const)
            .map(buildProposal)
            .map((p) => ({ ...p, auditorBlocked: auditorCheck(p) })),
    findProposal: (id: string): Proposal | null => {
        const type = id.replace(/^p-/, "") as WorkerPetType;
        if (!(type in proposalStates)) return null;
        const p = buildProposal(type);
        return { ...p, auditorBlocked: auditorCheck(p) };
    },
    approveProposal: (id: string): Proposal | null => {
        if (paused) throw new Error("Tus pets están en pausa.");
        const p = demoState.findProposal(id);
        if (!p) return null;
        if (p.status !== "pending") throw new Error("Esta propuesta ya no está pendiente.");
        const pet = pets.find((item) => item.type === p.petType);
        if (!pet?.enabled) throw new Error(`${pet?.name ?? "Ese pet"} está apagado.`);
        if (p.auditorBlocked) throw new Error(p.auditorBlocked);
        const state = proposalStates[p.petType];
        state.status = "approved";
        state.approvedAt = new Date().toISOString();
        state.appliedAmount = p.amount;
        applyEffect(p, 1);
        addMovement({
            actor: p.petType,
            title: p.doneTitle,
            amount: p.amount,
            direction: "internal",
            why: p.doneWhy,
            status: "done",
        });
        return demoState.findProposal(id);
    },
    rejectProposal: (id: string): Proposal | null => {
        const p = demoState.findProposal(id);
        if (!p || p.status !== "pending") return p;
        proposalStates[p.petType].status = "rejected";
        return demoState.findProposal(id);
    },
    undoProposal: (id: string): Proposal | null => {
        const p = demoState.findProposal(id);
        if (!p || p.status !== "approved") return p;
        applyEffect(p, -1);
        proposalStates[p.petType] = { status: "pending", approvedAt: null, appliedAmount: 0 };
        return demoState.findProposal(id);
    },
    getStatus: (): { paused: boolean } => ({ paused }),
    setPaused: (value: boolean): { paused: boolean } => {
        paused = value;
        return { paused };
    },
    getBoxes: (): Box[] => boxes,
    getSubscriptions: (): Subscription[] => subscriptions,
    getRules: (): RuleSet => rules,
    updateRules: (body: { petType?: string; rules?: Record<string, unknown> }): RuleSet => {
        const petType = body?.petType;
        if (!body || petType === undefined || !(petType in rules)) throw new Error("Regla no válida.");
        const key = petType as keyof RuleSet;
        Object.assign(rules[key], body.rules ?? {});
        if (key === "piggie" && typeof (body.rules as { mode?: unknown } | undefined)?.mode === "string") {
            const piggie = pets.find((p) => p.type === "piggie");
            if (piggie) piggie.mode = (body.rules as { mode: PetMode }).mode;
        }
        return rules;
    },
    getMovements: (): Movement[] => movements,
    getSettings: (): Settings => settings,
    updateSettings: (body: Partial<Settings>): Settings => {
        if (typeof body?.name === "string" && body.name.trim()) settings.name = body.name.trim();
        // El belotag es de solo lectura: nunca se cambia.
        if (typeof body?.maxPerDay === "number" && body.maxPerDay >= 100 && body.maxPerDay <= 5000) {
            settings.maxPerDay = Math.round(body.maxPerDay);
        }
        if (typeof body?.requireApproval === "boolean") settings.requireApproval = body.requireApproval;
        if (typeof body?.whatsappReports === "boolean") settings.whatsappReports = body.whatsappReports;
        if (typeof body?.fxAlertEnabled === "boolean") settings.fxAlertEnabled = body.fxAlertEnabled;
        if (typeof body?.autoDepositRindiendo === "boolean") settings.autoDepositRindiendo = body.autoDepositRindiendo;
        if (typeof body?.autoDepositImpuestos === "boolean") settings.autoDepositImpuestos = body.autoDepositImpuestos;
        if (typeof body?.fxAlertThreshold === "number" && body.fxAlertThreshold >= 15 && body.fxAlertThreshold <= 20) {
            settings.fxAlertThreshold = body.fxAlertThreshold;
        }
        return settings;
    },
    getFxQuote: (): { rate: number; currency: string } => ({ rate: 18.2, currency: "MXN" }),
    getReferral: (): Referral => referral,
    getDailyChallenge: (): DailyChallenge => dailyChallenge,
    completeDailyChallenge: (): DailyChallenge => {
        if (dailyChallenge.done) throw new Error("El reto de hoy ya está listo.");
        dailyChallenge.done = true;
        settings.streakXp = (settings.streakXp ?? 0) + dailyChallenge.xp;
        return dailyChallenge;
    },
    getMissions: (): Mission[] => missions,
    completeMission: (id: string): Mission => {
        const mission = missions.find((m) => m.id === id);
        if (!mission) throw new Error("Misión no encontrada.");
        if (mission.done) throw new Error("Esa misión ya está lista.");
        mission.done = true;
        settings.streakXp = (settings.streakXp ?? 0) + mission.xp;
        return mission;
    },
    getCustomPets: (): CustomPet[] => customPets,
    createCustomPet: (
        body: { name?: unknown; job?: unknown; icon?: unknown; tools?: unknown; maxPerMove?: unknown; mode?: unknown },
        validToolIds: readonly string[],
    ): CustomPet => {
        const name = typeof body?.name === "string" ? body.name.trim() : "";
        if (!name) throw new Error("Ponle un nombre a tu Belopet.");
        if (!Array.isArray(body?.tools) || body.tools.length === 0) throw new Error("Elige al menos una herramienta.");
        if (body.tools.some((t) => typeof t !== "string" || !validToolIds.includes(t))) {
            throw new Error("Hay herramientas que no existen.");
        }
        const custom: CustomPet = {
            id: `cp-${customPetCounter++}`,
            name,
            job: typeof body.job === "string" && body.job.trim() ? body.job.trim() : "Mi Belopet",
            icon: typeof body.icon === "string" ? body.icon : "",
            tools: body.tools as string[],
            maxPerMove: Math.max(0, Math.round(Number(body.maxPerMove) || 0)),
            mode: body.mode === "equilibrado" || body.mode === "intenso" ? body.mode : "cauteloso",
            enabled: true,
            createdAt: new Date().toISOString(),
        };
        customPets.push(custom);
        return custom;
    },
    updateCustomPet: (
        id: string,
        body: { name?: unknown; job?: unknown; icon?: unknown; tools?: unknown; maxPerMove?: unknown; mode?: unknown },
        validToolIds: readonly string[],
    ): CustomPet | null => {
        const c = customPets.find((p) => p.id === id);
        if (!c) return null;
        if (body?.name !== undefined) {
            const name = typeof body.name === "string" ? body.name.trim() : "";
            if (!name) throw new Error("Ponle un nombre a tu Belopet.");
            c.name = name;
        }
        if (body?.tools !== undefined) {
            if (!Array.isArray(body.tools) || body.tools.length === 0) throw new Error("Elige al menos una herramienta.");
            if (body.tools.some((t) => typeof t !== "string" || !validToolIds.includes(t))) {
                throw new Error("Hay herramientas que no existen.");
            }
            c.tools = body.tools as string[];
        }
        if (body?.job !== undefined) c.job = typeof body.job === "string" && body.job.trim() ? body.job.trim() : "Mi Belopet";
        if (typeof body?.icon === "string" && body.icon) c.icon = body.icon;
        if (typeof body?.maxPerMove === "number") c.maxPerMove = Math.max(0, Math.round(body.maxPerMove));
        if (body?.mode === "cauteloso" || body?.mode === "equilibrado" || body?.mode === "intenso") c.mode = body.mode;
        return c;
    },
    deleteCustomPet: (id: string): { ok: boolean } => {
        const index = customPets.findIndex((p) => p.id === id);
        if (index >= 0) customPets.splice(index, 1);
        return { ok: true };
    },
    toggleCustomPet: (id: string): CustomPet | null => {
        const c = customPets.find((p) => p.id === id);
        if (!c) return null;
        c.enabled = !c.enabled;
        return c;
    },
    deposit: (amount: unknown): Movement => {
        const valid = validAmount(amount);
        box("disponible").amount = round(box("disponible").amount + valid);
        return addMovement({
            actor: "user",
            title: "Ingreso a tu cuenta",
            amount: valid,
            direction: "in",
            why: "Ingresaste dinero. Tus pets lo revisarán y te propondrán qué hacer, sin mover nada sin tu sí.",
            status: "done",
        });
    },
    send: (to: unknown, amount: unknown): Movement => {
        const dest = typeof to === "string" ? to.trim() : "";
        if (!dest) throw new Error("¿A quién se lo envías? Escribe su $belotag.");
        const valid = validAmount(amount, box("disponible").amount);
        box("disponible").amount = round(box("disponible").amount - valid);
        return addMovement({
            actor: "user",
            title: `Envío a ${dest}`,
            amount: valid,
            direction: "out",
            why: "Lo enviaste tú. Los pets nunca envían dinero a otras cuentas.",
            status: "done",
        });
    },
    convert: (amount: unknown): Movement => {
        const valid = validAmount(amount, box("disponible").amount);
        const local = round(valid * USDT_TO_LOCAL_RATE);
        box("disponible").amount = round(box("disponible").amount - valid);
        return addMovement({
            actor: "user",
            title: `Convertiste a ${USDT_TO_LOCAL_CURRENCY}`,
            amount: valid,
            direction: "out",
            why: `Cambiaste ${valid} USD₮ por ${local.toLocaleString("es-MX", { minimumFractionDigits: 2 })} ${USDT_TO_LOCAL_CURRENCY} (tasa simulada ${USDT_TO_LOCAL_RATE}).`,
            status: "done",
        });
    },
    simulateIncome: (): { ok: boolean } => {
        // Reinicia el demo como si llegara un pago nuevo; conserva reglas,
        // pets, configuración y pets personalizados (igual que el mock).
        (["taxie", "piggie", "spike"] as const).forEach((type) => {
            proposalStates[type] = { status: "pending", approvedAt: null, appliedAmount: 0 };
        });
        box("disponible").amount = PAYMENT_AMOUNT;
        box("impuestos").amount = 108;
        box("rendimiento").amount = 150;
        subscriptions.forEach((s) => {
            s.chargesThisMonth = s.id === "s-musica" ? 2 : 1;
            s.duplicateFrozen = false;
        });
        movements = initialMovements();
        return { ok: true };
    },
};
