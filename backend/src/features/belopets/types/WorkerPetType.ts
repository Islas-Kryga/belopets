import type { PetType } from "./PetType.js";

/** Pets que proponen movimientos. El Auditor solo revisa. */
export type WorkerPetType = Exclude<PetType, "auditor">;
