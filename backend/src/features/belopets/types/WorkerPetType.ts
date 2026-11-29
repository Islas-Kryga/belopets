import type { PetType } from "./PetType.js";

/** Pets que proponen movimientos. El Auditor solo revisa y Pupi solo lee. */
export type WorkerPetType = Exclude<PetType, "auditor" | "pulpi">;
