/** `GET /notifications`: siempre con un botón (CTA). */
export interface NotificationResponseDTO {
    readonly id: string;
    readonly title: string;
    readonly body: string;
    readonly cta: { readonly label: string; readonly href: string };
    readonly read: boolean;
}
