import type { BoxId } from "./BoxId.js";

/** Qué pasa si el usuario aprueba. */
export type ProposalEffect =
    | { readonly kind: "move"; readonly from: BoxId; readonly to: BoxId; readonly amount: number }
    | { readonly kind: "pay-bill"; readonly billId: string; readonly from: BoxId; readonly amount: number }
    | { readonly kind: "freeze-duplicate"; readonly subscriptionId: string }
    | { readonly kind: "cancel-subscription"; readonly subscriptionId: string };
