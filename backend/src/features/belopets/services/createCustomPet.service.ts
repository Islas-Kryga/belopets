import { randomUUID } from "node:crypto";
import type { NewCustomPetRequest } from "../dto/belopets.request.dto.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { CustomPet } from "../types/index.js";

/** Un Belopet propio solo combina herramientas del catálogo; nunca mueve dinero sin tu sí. */
export const createCustomPetService = async (userId: string, data: NewCustomPetRequest): Promise<CustomPet> => {
    const state = getBelopetsState(userId);
    const pet: CustomPet = {
        id: `cp-${randomUUID()}`,
        name: data.name,
        job: data.job || "Mi Belopet",
        icon: data.icon,
        tools: [...new Set(data.tools)],
        maxPerMove: Math.round(data.maxPerMove),
        mode: data.mode,
        enabled: true,
        createdAt: new Date(),
    };
    state.customPets = [...state.customPets, pet];
    return pet;
};
