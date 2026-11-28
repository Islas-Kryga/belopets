import { userSubagentRepository } from "../subagents/index.js";
import type { UserSubagent } from "../subagents/subagent.types.js";
import { SubagentNotFoundError } from "../errors/index.js";

/**
 * Activa o desactiva un subagente del usuario.
 *
 * El filtro por `userId` ocurre en el repositorio: si el id existe pero es de
 * otra cuenta, `setActive` devuelve `null` y respondemos 404.
 *
 * @throws {SubagentNotFoundError} si no existe o no pertenece al usuario.
 */
export const setSubagentActiveService = async (
    userId: string,
    id: string,
    isActive: boolean,
): Promise<UserSubagent> => {
    const updated = await userSubagentRepository.setActive(id, userId, isActive);

    if (!updated) {
        throw new SubagentNotFoundError(id);
    }

    return updated;
};
