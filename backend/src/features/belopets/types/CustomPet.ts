import type { PetMode } from "./PetMode.js";

/** Belopet creado por el usuario combinando herramientas del catálogo (no crea herramientas nuevas). */
export interface CustomPet {
    readonly id: string;
    readonly name: string;
    readonly job: string;
    /** Data URL de imagen (emoji en SVG o imagen subida). */
    readonly icon: string;
    readonly tools: readonly string[];
    readonly maxPerMove: number;
    readonly mode: PetMode;
    readonly enabled: boolean;
    readonly createdAt: Date;
}
