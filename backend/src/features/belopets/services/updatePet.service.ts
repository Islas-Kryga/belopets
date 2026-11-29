import { randomUUID } from "node:crypto";
import { GLOBAL_CAPS, PET_CATALOG, PET_DEFAULTS } from "../engine/catalog.js";
import { formatUSD } from "../engine/money.js";
import { CapExceededError, PermissionDeniedError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { PermissionChange, PetConfig, PetMode, PetType, ToolId } from "../types/index.js";

/**
 * Cambia topes, modo o permisos de un pet. Un pet solo puede tener las
 * herramientas de su catálogo; cada alta o baja queda en el registro. El tope nuevo aplica de
 * inmediato: el Auditor revisa las propuestas pendientes en cada lectura.
 *
 * @throws {PermissionDeniedError} si es el Auditor: su configuración no se toca.
 * @throws {CapExceededError} si el tope pasa el general del servidor.
 */
export const updatePetService = async (
    userId: string,
    type: PetType,
    changes: {
        readonly maxPerMove?: number | undefined;
        readonly dailyCap?: number | undefined;
        readonly mode?: PetMode | undefined;
        readonly tools?: readonly ToolId[] | undefined;
    },
): Promise<PetConfig> => {
    if (PET_CATALOG[type].locked) throw new PermissionDeniedError("El Auditor siempre está activo para protegerte.");
    if (changes.maxPerMove !== undefined && changes.maxPerMove > GLOBAL_CAPS.perMove) {
        throw new CapExceededError(`El tope por movimiento no puede pasar de ${formatUSD(GLOBAL_CAPS.perMove)}.`);
    }

    if (changes.dailyCap !== undefined && changes.dailyCap > GLOBAL_CAPS.perDay) {
        throw new CapExceededError(`El tope diario no puede pasar de ${formatUSD(GLOBAL_CAPS.perDay)}.`);
    }
    const allowed = PET_DEFAULTS[type].tools;
    const foreign = changes.tools?.find((t) => !allowed.includes(t));
    if (foreign) throw new PermissionDeniedError(`${PET_CATALOG[type].name} no puede usar «${foreign}»: no está en su catálogo.`);

    const state = getBelopetsState(userId);
    const current = state.pets[type];
    const next: PetConfig = {
        ...current,
        maxPerMove: changes.maxPerMove === undefined ? current.maxPerMove : Math.round(changes.maxPerMove),
        dailyCap: changes.dailyCap === undefined ? current.dailyCap : Math.round(changes.dailyCap),
        mode: changes.mode ?? current.mode,
        tools: changes.tools ? allowed.filter((t) => changes.tools?.includes(t)) : current.tools,
    };
    const at = new Date().toISOString();
    const log = (tool: ToolId, action: PermissionChange["action"]): PermissionChange => ({ id: `perm-${randomUUID().slice(0, 8)}`, petType: type, tool, action, at });
    const granted = next.tools.filter((t) => !current.tools.includes(t)).map((t) => log(t, "granted"));
    const revoked = current.tools.filter((t) => !next.tools.includes(t)).map((t) => log(t, "revoked"));
    state.permissionLog = [...granted, ...revoked, ...state.permissionLog].slice(0, 100);
    state.pets = { ...state.pets, [type]: next };
    // El modo de Piggie es el mismo dato en su pet y en su regla.
    if (type === "piggie" && changes.mode) {
        state.rules = { ...state.rules, piggie: { ...state.rules.piggie, mode: changes.mode } };
    }
    return next;
};
