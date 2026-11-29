/** `GET /moods`: cómo está cada pet según lo que pasa con tu plata (estilo Tamagotchi). */
export interface PetMoodResponseDTO {
    readonly petType: "taxie" | "piggie" | "spike";
    readonly mood: "feliz" | "tranquilo" | "atento" | "preocupado" | "dormido";
    readonly reason: string;
    readonly cta: { readonly label: string; readonly href: string } | null;
}
