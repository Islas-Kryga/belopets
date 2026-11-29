import { formatLocal } from "../engine/fxBudget.js";
import { formatUSD as f } from "../engine/money.js";
import { MemoryNotFoundError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { BelopetsState, MemoryFact } from "../types/index.js";
import { listMovementsService } from "./listMovements.service.js";

type Derived = { readonly key: string; readonly fact: string; readonly source: string };
const names = (xs: readonly string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}` : (xs[0] ?? ""));

/** Lo que se deduce del uso: movimientos, suscripciones, reglas y pagos fijos. Sin LLM. */
async function derive(userId: string, state: BelopetsState): Promise<Derived[]> {
    const payers = [
        ...new Set(
            (await listMovementsService(userId))
                .filter((t) => t.type === "income" && t.description.startsWith("Pago de "))
                .map((t) => t.description.replace(/^Pago de /, "").replace(/ \(simulado\)$/, "")),
        ),
    ];
    const subs = state.subscriptions.filter((s) => !s.cancelled).sort((a, b) => b.amount - a.amount);
    const { taxie, piggie } = state.rules;
    return [
        ...(payers.length ? [{ key: "clientes", fact: `Cobras de ${names(payers)}.`, source: "movimientos" }] : []),
        ...(subs[0] ? [{ key: "suscripcion-cara", fact: `Tu suscripción más cara es ${subs[0].name} (${f(subs[0].amount)} al mes).`, source: "suscripciones" }] : []),
        { key: "modo", fact: `Prefieres que Piggie vaya en modo ${piggie.mode}.`, source: "reglas" },
        { key: "impuestos", fact: `Separas el ${taxie.percent}% de cada pago para impuestos.`, source: "reglas" },
        { key: "meta-emergencias", fact: `Tu meta de emergencias es ${f(piggie.emergencyGoal)}.`, source: "reglas" },
        ...(state.localBills.length
            ? [{ key: "pagos-pesos", fact: `Pagas ${names(state.localBills.map((b) => b.name))} en pesos (${formatLocal(state.localBills.reduce((s, b) => s + b.amount, 0))} al mes).`, source: "pagos fijos" }]
            : []),
    ];
}

/**
 * `GET /memory`: refresca lo que Pulpi sabe (sin lo que la persona borró) y lo
 * devuelve. Sirve para personalizar respuestas; nunca para mover dinero.
 */
export const listMemoryService = async (userId: string, now = new Date()): Promise<MemoryFact[]> => {
    const state = getBelopetsState(userId);
    const byId = new Map(state.memory.map((m) => [m.id, m]));
    state.memory = (await derive(userId, state))
        .filter((d) => !state.forgottenMemory.includes(d.key))
        .map((d) => {
            const id = `mem-${d.key}`;
            return { id, userId, fact: d.fact, source: d.source, createdAt: byId.get(id)?.createdAt ?? now.toISOString() };
        });
    return [...state.memory];
};

/** `DELETE /memory/:id`: lo borra y no se vuelve a deducir. */
export const forgetMemoryService = async (userId: string, id: string): Promise<MemoryFact[]> => {
    const state = getBelopetsState(userId);
    if (!(await listMemoryService(userId)).some((m) => m.id === id)) throw new MemoryNotFoundError(id);
    state.forgottenMemory = [...state.forgottenMemory, id.replace(/^mem-/, "")];
    state.memory = state.memory.filter((m) => m.id !== id);
    return [...state.memory];
};
