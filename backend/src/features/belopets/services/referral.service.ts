/**
 * `GET /referral`: el programa de referidos de Belo, simulado para la demo.
 * Tú ganas USDT 3 por amigo y tu amigo USDT 5 al completar sus misiones.
 * Solo se muestra: no mueve dinero ni da XP.
 */
export interface ReferralResponseDTO {
    readonly code: string;
    readonly referrerReward: number;
    readonly referredReward: number;
    readonly invited: number;
    readonly earned: number;
    readonly missions: readonly { readonly id: string; readonly title: string; readonly done: boolean }[];
}

export const getReferralService = (userId: string): ReferralResponseDTO => ({
    code: `$${userId}`,
    referrerReward: 3,
    referredReward: 5,
    invited: 2,
    earned: 3,
    missions: [
        { id: "r-m1", title: "Tu amigo crea su cuenta en Belo", done: true },
        { id: "r-m2", title: "Tu amigo completa su primera misión", done: false },
        { id: "r-m3", title: "Tu amigo completa una misión más", done: false },
    ],
});
