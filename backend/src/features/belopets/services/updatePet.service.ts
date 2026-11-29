import { GLOBAL_CAPS, PET_CATALOG } from "../engine/catalog.js";
import { formatUSD } from "../engine/money.js";
import { CapExceededError, PermissionDeniedError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { PetConfig, PetMode, PetType } from "../types/index.js";

/**
 * Cambia el tope por movimiento o el modo de un pet. El tope nuevo aplica de
 * inmediato: el Auditor revisa las propuestas pendientes en cada lectura.
 *
 * @throws {PermissionDeniedError} si es el Auditor: su configuración no se toca.
 * @throws {CapExceededError} si el tope pasa el general del servidor.
 */
export const updatePetService = async (
    userId: string,
    type: PetType,
    changes: { readonly maxPerMove?: number | undefined; readonly mode?: PetMode | undefined },
): Promise<PetConfig> => {
    if (PET_CATALOG[type].locked) throw new PermissionDeniedError("El Auditor siempre está activo para protegerte.");
    if (changes.maxPerMove !== undefined && changes.maxPerMove > GLOBAL_CAPS.perMove) {
        throw new CapExceededError(`El tope por movimiento no puede pasar de ${formatUSD(GLOBAL_CAPS.perMove)}.`);
    }

    const state = getBelopetsState(userId);
    const current = state.pets[type];
    const next: PetConfig = {
        ...current,
        maxPerMove: changes.maxPerMove === undefined ? current.maxPerMove : Math.round(changes.maxPerMove),
        mode: changes.mode ?? current.mode,
    };
    state.pets = { ...state.pets, [type]: next };
    // El modo de Piggie es el mismo dato en su pet y en su regla.
    if (type === "piggie" && changes.mode) {
        state.rules = { ...state.rules, piggie: { ...state.rules.piggie, mode: changes.mode } };
    }
    return next;
};
