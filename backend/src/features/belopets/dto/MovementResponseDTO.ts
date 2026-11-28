import type { PetType } from "../types/index.js";

/** `Movement` de `frontend/core/types.ts`. `amount` va siempre en positivo. */
export interface MovementResponseDTO {
    readonly id: string;
    readonly actor: PetType | "belo" | "user";
    readonly title: string;
    readonly amount: number;
    readonly direction: "in" | "out" | "internal" | "none";
    readonly createdAt: string;
    readonly why: string;
    readonly status: "done" | "rejected" | "undone";
}
