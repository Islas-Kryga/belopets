import { BELOPETS_DEMO_USER_ID, DEMO_ACCOUNTS } from "../../../core/db/seeds/demoData.js";
import { dayOf, spentOn } from "../engine/auditor.js";
import { BOX_BY_KIND, BOX_GOALS, DEMO_INCOME, PET_DEFAULTS, goalsOf } from "../engine/catalog.js";
import { round2 } from "../engine/money.js";
import { buildPlan } from "../engine/rules.js";
import { ProposalNotFoundError } from "../errors/index.js";
import type { BelopetsState, BoxId, PetConfig, PetType, Proposal, WorkerPetType } from "../types/index.js";

/**
 * Estado Belopets por usuario (pets, reglas, suscripciones, pagos fijos,
 * propuestas, pausa). Vive en memoria: se pierde al reiniciar y no sirve con
 * varias instancias. El dinero y el historial van por el MCP de Belo.
 * ponytail: Map en memoria; tablas MySQL cuando haga falta sobrevivir reinicios.
 */
const pet = (type: PetType): PetConfig => ({
    type,
    enabled: true,
    ...PET_DEFAULTS[type],
    mode: type === "auditor" ? "cauteloso" : "equilibrado",
});

/** Saldos del seed, para armar la primera tanda sin esperar a la base. */
const seedBalances = (userId: string): Record<BoxId, number> => {
    const balances: Record<BoxId, number> = { disponible: 0, impuestos: 0, rendimiento: 0, emergencias: 0 };
    for (const account of DEMO_ACCOUNTS) {
        const box = BOX_BY_KIND[account.kind];
        if (account.userId === userId && box) balances[box] = account.balance;
    }
    return balances;
};

const initialState = (userId: string, now = new Date()): BelopetsState => {
    const state: BelopetsState = {
        pets: { piggie: pet("piggie"), spike: pet("spike"), taxie: pet("taxie"), pulpi: pet("pulpi"), auditor: pet("auditor") },
        rules: {
            taxie: { percent: 15 },
            piggie: { minFree: 300, maxToYield: 100, mode: "equilibrado", emergencyGoal: BOX_GOALS.emergencias },
            spike: { duplicates: true, unused: false, unusual: false },
        },
        // Datos simulados: Música+ cobrada dos veces es el caso del guion.
        subscriptions: [
            { id: "s-musica", name: "Música+", amount: 9.99, chargesThisMonth: 2, daysSinceLastUse: 1, duplicateFrozen: false, cancelled: false, nextChargeInDays: 12 },
            { id: "s-video", name: "Cine en casa", amount: 7.5, previousAmount: 5.99, chargesThisMonth: 1, daysSinceLastUse: 74, duplicateFrozen: false, cancelled: false, nextChargeInDays: 3 },
            { id: "s-nube", name: "Nube de fotos", amount: 2.99, chargesThisMonth: 1, daysSinceLastUse: 3, duplicateFrozen: false, cancelled: false, nextChargeInDays: 7 },
        ],
        bills: [
            { id: "b-arriendo", name: "Arriendo de diciembre", amount: 250, previousAmount: 250, dueInDays: 9, paid: false },
            { id: "b-internet", name: "Internet", amount: 30, previousAmount: 25, dueInDays: 12, paid: false },
        ],
        proposals: [],
        skipped: [],
        spentToday: { date: dayOf(now), total: 0, byPet: {} },
        paused: false,
        customPets: [],
        displayName: null,
        prefs: { whatsappReports: true, fxAlertEnabled: true, fxAlertThreshold: 17.5, autoDepositImpuestos: false, autoDepositRindiendo: false },
        permissionLog: [],
        pausedAt: null,
        // Datos simulados: en pesos no le alcanza para luz y celular de esta semana.
        localBalance: 400,
        localBills: [
            { id: "bl-luz", name: "Luz y agua", amount: 620, previousAmount: 580, dueInDays: 5, paid: false },
            { id: "bl-celular", name: "Plan de celular", amount: 280, previousAmount: 280, dueInDays: 6, paid: false },
        ],
        memory: [],
        forgottenMemory: [],
        notificationsRead: [],
        habits: {},
        dailyDone: [],
    };

    // Guion: Valeria acaba de recibir $500 de Estudio Nube y sus pets ya propusieron.
    if (userId === BELOPETS_DEMO_USER_ID) {
        const plan = buildPlan({
            income: DEMO_INCOME.amount,
            balances: seedBalances(userId),
            rules: state.rules,
            pets: state.pets,
            subscriptions: state.subscriptions,
            bills: state.bills,
            goals: goalsOf(state.rules),
            pending: [],
            now,
        });
        state.proposals = plan.proposals;
        state.skipped = plan.skipped;
    }
    return state;
};

const states = new Map<string, BelopetsState>();

export function getBelopetsState(userId: string): BelopetsState {
    let state = states.get(userId);
    if (!state) {
        state = initialState(userId);
        states.set(userId, state);
    }
    return state;
}

/** Nube (Supabase): pone el estado guardado de un usuario, o `null` para empezar de cero. */
export function setBelopetsState(userId: string, state: BelopetsState | null): void {
    if (state) states.set(userId, state);
    else states.delete(userId);
}

export function findProposal(state: BelopetsState, id: string): Proposal {
    const proposal = state.proposals.find((p) => p.id === id);
    if (!proposal) throw new ProposalNotFoundError(id);
    return proposal;
}

export function replaceProposal(state: BelopetsState, next: Proposal): void {
    state.proposals = state.proposals.map((p) => (p.id === next.id ? next : p));
}

/** Suma (o resta, al deshacer) lo que un pet movió hoy, para los topes diarios. */
export function addSpent(state: BelopetsState, petType: WorkerPetType, amount: number, now = new Date()): void {
    const today = spentOn(state.spentToday, now);
    state.spentToday = {
        date: today.date,
        total: round2(Math.max(0, today.total + amount)),
        byPet: { ...today.byPet, [petType]: round2(Math.max(0, (today.byPet[petType] ?? 0) + amount)) },
    };
}

/**
 * Candado por propuesta: se toma antes del primer `await`, así un doble clic
 * (o dos pestañas) nunca ejecuta el mismo movimiento dos veces.
 */
const inFlight = new Set<string>();

export function lockProposal(id: string): boolean {
    if (inFlight.has(id)) return false;
    inFlight.add(id);
    return true;
}

export function unlockProposal(id: string): void {
    inFlight.delete(id);
}
