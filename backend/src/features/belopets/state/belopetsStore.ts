import { ProposalNotFoundError } from "../errors/index.js";
import type { BelopetsState, PetConfig, PetType, Proposal } from "../types/index.js";

/**
 * Estado Belopets por usuario (pets, reglas, suscripciones, propuestas, pausa).
 *
 * Vive en memoria igual que `agents/approvals/pendingApprovals.ts`: se pierde
 * al reiniciar y no sirve con varias instancias. El dinero y el historial sí
 * van por los repositorios de `accounts` y `transactions`.
 * ponytail: Map en memoria; tablas MySQL cuando haga falta sobrevivir reinicios.
 */
const pet = (type: PetType, maxPerMove: number): PetConfig => ({
    type,
    enabled: true,
    maxPerMove,
    mode: type === "auditor" ? "cauteloso" : "equilibrado",
});

const initialState = (): BelopetsState => ({
    pets: {
        piggie: pet("piggie", 200),
        spike: pet("spike", 200),
        taxie: pet("taxie", 200),
        auditor: pet("auditor", 0),
    },
    rules: {
        taxie: { percent: 15 },
        piggie: { minFree: 300, maxToYield: 100, mode: "equilibrado" },
        spike: { duplicates: true, unused: false, unusual: false },
    },
    // Datos simulados: Música+ cobrada dos veces es el caso del guion.
    subscriptions: [
        { id: "s-musica", name: "Música+", amount: 9.99, chargesThisMonth: 2, daysSinceLastUse: 1, duplicateFrozen: false },
        { id: "s-video", name: "Cine en casa", amount: 7.5, chargesThisMonth: 1, daysSinceLastUse: 74, duplicateFrozen: false },
        { id: "s-nube", name: "Nube de fotos", amount: 2.99, chargesThisMonth: 1, daysSinceLastUse: 3, duplicateFrozen: false },
    ],
    proposals: [],
    paused: false,
    customPets: [],
    displayName: null,
});

const states = new Map<string, BelopetsState>();

export function getBelopetsState(userId: string): BelopetsState {
    let state = states.get(userId);
    if (!state) {
        state = initialState();
        states.set(userId, state);
    }
    return state;
}

export function findProposal(state: BelopetsState, id: string): Proposal {
    const proposal = state.proposals.find((p) => p.id === id);
    if (!proposal) throw new ProposalNotFoundError(id);
    return proposal;
}

export function replaceProposal(state: BelopetsState, next: Proposal): void {
    state.proposals = state.proposals.map((p) => (p.id === next.id ? next : p));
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
