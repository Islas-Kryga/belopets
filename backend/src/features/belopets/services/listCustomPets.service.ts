import { getBelopetsState } from "../state/belopetsStore.js";
import type { CustomPet } from "../types/index.js";

export const listCustomPetsService = async (userId: string): Promise<readonly CustomPet[]> =>
    getBelopetsState(userId).customPets;
