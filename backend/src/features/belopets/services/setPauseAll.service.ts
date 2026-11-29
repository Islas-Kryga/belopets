import { getBelopetsState } from "../state/belopetsStore.js";

/** En pausa: un pago nuevo no genera propuestas y no se puede aprobar nada. */
export const setPauseAllService = async (userId: string, paused: boolean): Promise<boolean> => {
    const state = getBelopetsState(userId);
    state.paused = paused;
    if (paused && !state.pausedAt) state.pausedAt = new Date().toISOString();
    return paused;
};
