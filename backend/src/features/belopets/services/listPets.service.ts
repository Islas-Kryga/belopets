import { getBelopetsState } from "../state/belopetsStore.js";
import type { PetConfig } from "../types/index.js";

export const listPetsService = async (userId: string): Promise<PetConfig[]> =>
    Object.values(getBelopetsState(userId).pets);
