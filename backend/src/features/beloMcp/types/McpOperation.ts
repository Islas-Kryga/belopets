import type { AccountKind } from "../../../core/db/index.js";

/**
 * Operación que mueve dinero (o congela un cobro de tarjeta). Solo se ejecuta
 * con `executeApprovedOperation` y una aprobación.
 */
export type McpOperation =
    | { readonly kind: "transfer"; readonly fromKind: AccountKind; readonly toKind: AccountKind; readonly amount: number }
    | { readonly kind: "deposit"; readonly toKind: AccountKind; readonly amount: number }
    | { readonly kind: "pay"; readonly fromKind: AccountKind; readonly amount: number; readonly payee: string }
    | { readonly kind: "card-freeze"; readonly merchant: string; readonly amount: number }
    | { readonly kind: "card-cancel"; readonly merchant: string; readonly amount: number };
