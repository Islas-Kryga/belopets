/** `GET /recommendations`: algo concreto que hacer, con el botón que lo resuelve. */
export interface RecommendationResponseDTO {
    readonly id: string;
    readonly title: string;
    readonly body: string;
    readonly cta: { readonly label: string; readonly href: string };
}
