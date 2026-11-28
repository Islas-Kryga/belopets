import { userSubagentRepository } from "../subagents/index.js";
import type { UserSubagent } from "../subagents/subagent.types.js";

/**
 * Subagentes creados por el usuario autenticado.
 *
 * El filtrado por `userId` ocurre en el repositorio, nunca en memoria del
 * controller, para que no exista un camino donde se devuelvan subagentes de
 * otra cuenta.
 */
export const listUserSubagentsService = async (
    userId: string,
): Promise<UserSubagent[]> => userSubagentRepository.findByUserId(userId);
