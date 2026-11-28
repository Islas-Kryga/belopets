import { getBelopetsState } from "../state/belopetsStore.js";

export const getStatusService = async (userId: string): Promise<boolean> => getBelopetsState(userId).paused;
